package com.jobwork.config;

import com.jobwork.domain.EntryType;
import com.jobwork.dto.*;
import com.jobwork.repo.JobOrderRepository;
import com.jobwork.service.JobOrderService;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * Seeds 9 sample orders covering every status, only when the orders table is empty.
 * It goes through the real service, so every rule (limits, reconciliation, reversal) is applied to the demo data too.
 * To re-seed: drop the database (docker compose down -v) and start the backend again.
 */
@Component
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true")
public class DataSeeder implements CommandLineRunner {
    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);
    private final JobOrderService service;
    private final JobOrderRepository orders;

    public DataSeeder(JobOrderService service, JobOrderRepository orders) {
        this.service = service;
        this.orders = orders;
    }

    private long order(String sub, String item, String process, int qty, String rate, LocalDate due) {
        return service.createOrder(new CreateOrderRequest(sub, item, process, qty, new BigDecimal(rate), due))
                .order().id();
    }

    private void dispatch(long id, String dc, LocalDate date, int qty) {
        service.dispatch(id, new DispatchRequest(dc, date, qty));
    }

    private OrderDetail ret(long id, LocalDate date, int a, int r, int w, int s) {
        return service.recordReturn(id, new ReturnRequest(date, a, r, w, s));
    }

    @Override
    public void run(String... args) {
        if (orders.count() > 0) {
            log.info("Seed skipped: orders already exist.");
            return;
        }
        LocalDate t = LocalDate.now();

        // OPEN (nothing dispatched)
        order("Precision Turners", "Shaft blank SB-120", "CNC turning", 500, "12.50", t.plusDays(10));
        order("Lakshmi Forgings", "Axle pin AP-30", "Heat treatment", 250, "18.00", t.plusDays(14));

        // PARTIALLY DISPATCHED
        long o3 = order("Apex Machining", "Gear housing GH-45", "Milling", 300, "28.00", t.plusDays(5));
        dispatch(o3, "DC-1001", t.minusDays(2), 150);

        long o4 = order("Kaveri Fabricators", "Panel PN-7", "Powder coating", 600, "7.25", t.plusDays(3));
        dispatch(o4, "DC-1005", t.minusDays(4), 200);
        dispatch(o4, "DC-1006", t.minusDays(1), 150);

        // IN PROCESS (everything sent, nothing back) and overdue
        long o5 = order("Sri Murugan Engineering", "Flange F-80", "Drilling", 400, "9.75", t.minusDays(4));
        dispatch(o5, "DC-1002", t.minusDays(15), 400);

        // PARTIALLY RETURNED + overdue, with a reversed mistake in the history
        long o6 = order("Apex Machining", "Bracket BR-22", "Bending and welding", 200, "15.00", t.minusDays(2));
        dispatch(o6, "DC-1003", t.minusDays(12), 200);
        OrderDetail wrong = ret(o6, t.minusDays(5), 30, 0, 0, 0);
        service.reverse(o6, new ReversalRequest(EntryType.RETURN,
                wrong.timeline().get(wrong.timeline().size() - 1).id(), "Counted against the wrong order"));
        ret(o6, t.minusDays(3), 120, 10, 15, 5);                       // 150 back, 50 pending

        // PARTIALLY RETURNED while only part of the order was dispatched
        long o7 = order("Kaveri Fabricators", "Hinge HG-12", "Zinc plating", 300, "4.50", t.plusDays(6));
        dispatch(o7, "DC-1007", t.minusDays(9), 200);
        ret(o7, t.minusDays(2), 150, 0, 0, 0);                         // 50 pending, 100 not yet dispatched

        // CLOSED in one return
        long o8 = order("Precision Turners", "Bush BS-08", "Honing", 100, "6.00", t.minusDays(10));
        dispatch(o8, "DC-1004", t.minusDays(20), 100);
        ret(o8, t.minusDays(11), 95, 3, 0, 2);

        // CLOSED after two returns
        long o9 = order("Lakshmi Forgings", "Spacer SP-5", "Grinding", 150, "3.75", t.plusDays(2));
        dispatch(o9, "DC-1008", t.minusDays(14), 150);
        ret(o9, t.minusDays(6), 100, 5, 0, 0);
        ret(o9, t.minusDays(1), 40, 0, 5, 0);

        log.info("Seeded 9 sample job work orders.");
    }
}
