package com.jobwork;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.jayway.jsonpath.JsonPath;
import com.jobwork.dto.*;
import com.jobwork.service.BusinessRuleException;
import com.jobwork.service.JobOrderService;
import java.time.LocalDate;
import java.util.UUID;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class OrderApiTest {
    @Autowired MockMvc mvc;
    @Autowired JobOrderService service;

    private static final String TODAY = LocalDate.now().toString();

    private long createOrder(int qty) throws Exception {
        String body = """
            {"subcontractor":"Test Subcon","item":"Part A","process":"Milling","quantity":%d,
             "ratePerPiece":10.50,"expectedReturnDate":"%s"}""".formatted(qty, LocalDate.now().plusDays(7));
        String res = mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(res, "$.order.id")).longValue();
    }

    private String dispatchJson(String dc, int qty) {
        return "{\"dcNumber\":\"%s\",\"dispatchDate\":\"%s\",\"quantity\":%d}".formatted(dc, TODAY, qty);
    }

    private String returnJson(int a, int r, int w, int s) {
        return "{\"returnDate\":\"%s\",\"accepted\":%d,\"rejected\":%d,\"rework\":%d,\"scrap\":%d}"
                .formatted(TODAY, a, r, w, s);
    }

    private String dc() { return "DC-" + UUID.randomUUID().toString().substring(0, 8); }

    @Test
    void rejectsDispatchBeyondOrderedQuantity() throws Exception {
        long id = createOrder(100);
        mvc.perform(post("/api/orders/{id}/dispatches", id).contentType(MediaType.APPLICATION_JSON)
                .content(dispatchJson(dc(), 60))).andExpect(status().isCreated());
        mvc.perform(post("/api/orders/{id}/dispatches", id).contentType(MediaType.APPLICATION_JSON)
                .content(dispatchJson(dc(), 41))).andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.message", containsString("40")));
    }

    @Test
    void rejectsReturnBeyondPendingQuantity() throws Exception {
        long id = createOrder(100);
        mvc.perform(post("/api/orders/{id}/dispatches", id).contentType(MediaType.APPLICATION_JSON)
                .content(dispatchJson(dc(), 50))).andExpect(status().isCreated());
        mvc.perform(post("/api/orders/{id}/returns", id).contentType(MediaType.APPLICATION_JSON)
                .content(returnJson(30, 15, 5, 1))).andExpect(status().isUnprocessableEntity());
        // exactly the pending amount is fine
        mvc.perform(post("/api/orders/{id}/returns", id).contentType(MediaType.APPLICATION_JSON)
                .content(returnJson(30, 10, 5, 5))).andExpect(status().isCreated())
                .andExpect(jsonPath("$.order.reconciliation.pending", is(0)));
    }

    @Test
    void duplicateChallanNumberIsConflict() throws Exception {
        long id = createOrder(100);
        String dc = dc();
        mvc.perform(post("/api/orders/{id}/dispatches", id).contentType(MediaType.APPLICATION_JSON)
                .content(dispatchJson(dc, 10))).andExpect(status().isCreated());
        mvc.perform(post("/api/orders/{id}/dispatches", id).contentType(MediaType.APPLICATION_JSON)
                .content(dispatchJson(dc.toLowerCase(), 10))).andExpect(status().isConflict());
    }

    @Test
    void invalidInputReturns400AndUnknownOrderReturns404() throws Exception {
        long id = createOrder(100);
        mvc.perform(post("/api/orders/{id}/dispatches", id).contentType(MediaType.APPLICATION_JSON)
                .content(dispatchJson("", -5))).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.quantity").exists());
        mvc.perform(post("/api/orders/{id}/returns", id).contentType(MediaType.APPLICATION_JSON)
                .content(returnJson(-1, 0, 0, 0))).andExpect(status().isBadRequest());
        mvc.perform(get("/api/orders/{id}", 999999)).andExpect(status().isNotFound());
    }

    @Test
    void fullFlowKeepsReconciliationBalancedAndClosesOrder() throws Exception {
        long id = createOrder(100);
        mvc.perform(post("/api/orders/{id}/dispatches", id).contentType(MediaType.APPLICATION_JSON)
                .content(dispatchJson(dc(), 100))).andExpect(status().isCreated())
                .andExpect(jsonPath("$.order.status", is("IN_PROCESS")));
        mvc.perform(post("/api/orders/{id}/returns", id).contentType(MediaType.APPLICATION_JSON)
                .content(returnJson(60, 5, 3, 2))).andExpect(status().isCreated())
                .andExpect(jsonPath("$.order.status", is("PARTIALLY_RETURNED")))
                .andExpect(jsonPath("$.order.reconciliation.pending", is(30)));
        mvc.perform(post("/api/orders/{id}/returns", id).contentType(MediaType.APPLICATION_JSON)
                .content(returnJson(30, 0, 0, 0))).andExpect(status().isCreated())
                .andExpect(jsonPath("$.order.status", is("CLOSED")))
                .andExpect(jsonPath("$.order.reconciliation.balanced", is(true)))
                .andExpect(jsonPath("$.timeline", hasSize(3)));
    }

    @Test
    void reversalAppendsEntryRestoresPendingAndCannotRepeat() throws Exception {
        long id = createOrder(100);
        mvc.perform(post("/api/orders/{id}/dispatches", id).contentType(MediaType.APPLICATION_JSON)
                .content(dispatchJson(dc(), 100))).andExpect(status().isCreated());
        String res = mvc.perform(post("/api/orders/{id}/returns", id).contentType(MediaType.APPLICATION_JSON)
                .content(returnJson(40, 0, 0, 0))).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        int returnId = JsonPath.read(res, "$.timeline[1].id");
        String reversal = "{\"entryType\":\"RETURN\",\"entryId\":%d,\"reason\":\"Wrong count\"}".formatted(returnId);

        mvc.perform(post("/api/orders/{id}/reversals", id).contentType(MediaType.APPLICATION_JSON).content(reversal))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.order.reconciliation.pending", is(100)))
                .andExpect(jsonPath("$.timeline", hasSize(3)))              // history only grows
                .andExpect(jsonPath("$.timeline[1].reversed", is(true)));
        mvc.perform(post("/api/orders/{id}/reversals", id).contentType(MediaType.APPLICATION_JSON).content(reversal))
                .andExpect(status().isConflict());
    }

    @Test
    void dispatchCannotBeReversedWhileReturnsDependOnIt() throws Exception {
        long id = createOrder(100);
        String res = mvc.perform(post("/api/orders/{id}/dispatches", id).contentType(MediaType.APPLICATION_JSON)
                .content(dispatchJson(dc(), 50))).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        int dispatchId = JsonPath.read(res, "$.timeline[0].id");
        mvc.perform(post("/api/orders/{id}/returns", id).contentType(MediaType.APPLICATION_JSON)
                .content(returnJson(40, 0, 0, 0))).andExpect(status().isCreated());
        mvc.perform(post("/api/orders/{id}/reversals", id).contentType(MediaType.APPLICATION_JSON)
                .content("{\"entryType\":\"DISPATCH\",\"entryId\":%d,\"reason\":\"Mistake\"}".formatted(dispatchId)))
                .andExpect(status().isUnprocessableEntity());
    }

    /** Two simultaneous returns of 60 against 100 pending: exactly one may succeed. */
    @Test
    void simultaneousReturnsCannotOverReturn() throws Exception {
        long id = createOrder(100);
        service.dispatch(id, new DispatchRequest(dc(), LocalDate.now(), 100));

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch start = new CountDownLatch(1);
        AtomicInteger ok = new AtomicInteger();
        AtomicInteger rejected = new AtomicInteger();
        Callable<Void> task = () -> {
            start.await();
            try {
                service.recordReturn(id, new ReturnRequest(LocalDate.now(), 60, 0, 0, 0));
                ok.incrementAndGet();
            } catch (BusinessRuleException e) {
                rejected.incrementAndGet();
            }
            return null;
        };
        Future<Void> f1 = pool.submit(task);
        Future<Void> f2 = pool.submit(task);
        start.countDown();
        f1.get(20, TimeUnit.SECONDS);
        f2.get(20, TimeUnit.SECONDS);
        pool.shutdown();

        assertEquals(1, ok.get());
        assertEquals(1, rejected.get());
        assertEquals(40, service.getOrder(id).order().reconciliation().pending());
    }

    @Test
    void partialDispatchThenFullDispatchThenReturnClosesOrder() throws Exception {
        long id = createOrder(100);
        mvc.perform(post("/api/orders/{id}/dispatches", id).contentType(MediaType.APPLICATION_JSON)
                .content(dispatchJson(dc(), 40))).andExpect(status().isCreated())
                .andExpect(jsonPath("$.order.status", is("PARTIALLY_DISPATCHED")))
                .andExpect(jsonPath("$.remainingToDispatch", is(60)));
        mvc.perform(post("/api/orders/{id}/dispatches", id).contentType(MediaType.APPLICATION_JSON)
                .content(dispatchJson(dc(), 60))).andExpect(status().isCreated())
                .andExpect(jsonPath("$.order.status", is("IN_PROCESS")));
        mvc.perform(post("/api/orders/{id}/returns", id).contentType(MediaType.APPLICATION_JSON)
                .content(returnJson(70, 10, 10, 10))).andExpect(status().isCreated())
                .andExpect(jsonPath("$.order.status", is("CLOSED")));
    }

    /** Everything sent so far came back, but the order is not closed until the whole quantity has been dispatched. */
    @Test
    void orderStaysOpenUntilEverythingOrderedIsDispatchedAndReturned() throws Exception {
        long id = createOrder(100);
        mvc.perform(post("/api/orders/{id}/dispatches", id).contentType(MediaType.APPLICATION_JSON)
                .content(dispatchJson(dc(), 40))).andExpect(status().isCreated());
        mvc.perform(post("/api/orders/{id}/returns", id).contentType(MediaType.APPLICATION_JSON)
                .content(returnJson(40, 0, 0, 0))).andExpect(status().isCreated())
                .andExpect(jsonPath("$.order.status", is("PARTIALLY_RETURNED")))
                .andExpect(jsonPath("$.order.reconciliation.pending", is(0)));
        mvc.perform(post("/api/orders/{id}/dispatches", id).contentType(MediaType.APPLICATION_JSON)
                .content(dispatchJson(dc(), 60))).andExpect(status().isCreated())
                .andExpect(jsonPath("$.order.status", is("PARTIALLY_RETURNED")))
                .andExpect(jsonPath("$.order.reconciliation.pending", is(60)));
        mvc.perform(post("/api/orders/{id}/returns", id).contentType(MediaType.APPLICATION_JSON)
                .content(returnJson(55, 5, 0, 0))).andExpect(status().isCreated())
                .andExpect(jsonPath("$.order.status", is("CLOSED")));
    }

    @Test
    void dashboardSummaryHasACountForEveryStatus() throws Exception {
        createOrder(10);
        mvc.perform(get("/api/orders/summary")).andExpect(status().isOk())
                .andExpect(jsonPath("$.statusCounts.OPEN").exists())
                .andExpect(jsonPath("$.statusCounts.PARTIALLY_DISPATCHED").exists())
                .andExpect(jsonPath("$.statusCounts.IN_PROCESS").exists())
                .andExpect(jsonPath("$.statusCounts.PARTIALLY_RETURNED").exists())
                .andExpect(jsonPath("$.statusCounts.CLOSED").exists())
                .andExpect(jsonPath("$.totalOrders", greaterThanOrEqualTo(1)));
    }
}
