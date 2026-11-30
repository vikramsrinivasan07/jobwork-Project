package com.jobwork.web;

import com.jobwork.domain.OrderStatus;
import com.jobwork.dto.*;
import com.jobwork.service.JobOrderService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/orders")
public class OrderController {
    private final JobOrderService service;

    public OrderController(JobOrderService service) { this.service = service; }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderDetail create(@Valid @RequestBody CreateOrderRequest request) {
        return service.createOrder(request);
    }

    @GetMapping
    public List<OrderSummary> list(@RequestParam(required = false) OrderStatus status,
                                   @RequestParam(required = false) String subcontractor,
                                   @RequestParam(required = false) Boolean overdue,
                                   @RequestParam(required = false) String search) {
        return service.listOrders(status, subcontractor, overdue, search);
    }

    @GetMapping("/summary")
    public DashboardSummary summary() { return service.dashboard(); }

    @GetMapping("/{id}")
    public OrderDetail get(@PathVariable Long id) { return service.getOrder(id); }

    @PostMapping("/{id}/dispatches")
    @ResponseStatus(HttpStatus.CREATED)
    public OrderDetail dispatch(@PathVariable Long id, @Valid @RequestBody DispatchRequest request) {
        return service.dispatch(id, request);
    }

    @PostMapping("/{id}/returns")
    @ResponseStatus(HttpStatus.CREATED)
    public OrderDetail recordReturn(@PathVariable Long id, @Valid @RequestBody ReturnRequest request) {
        return service.recordReturn(id, request);
    }

    @PostMapping("/{id}/reversals")
    @ResponseStatus(HttpStatus.CREATED)
    public OrderDetail reverse(@PathVariable Long id, @Valid @RequestBody ReversalRequest request) {
        return service.reverse(id, request);
    }
}
