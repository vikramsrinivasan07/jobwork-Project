package com.jobwork.service;

import com.jobwork.domain.*;
import com.jobwork.dto.*;
import com.jobwork.repo.*;
import java.time.Clock;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class JobOrderService {
    private final JobOrderRepository orders;
    private final DispatchRepository dispatches;
    private final JobReturnRepository returns;
    private final Clock clock;

    public JobOrderService(JobOrderRepository orders, DispatchRepository dispatches, JobReturnRepository returns,
                           Clock clock) {
        this.orders = orders;
        this.dispatches = dispatches;
        this.returns = returns;
        this.clock = clock;
    }

    // ------------------------------------------------------------------ commands

    @Transactional
    public OrderDetail createOrder(CreateOrderRequest r) {
        JobOrder o = new JobOrder("TMP-" + UUID.randomUUID(), r.subcontractor().trim(), r.item().trim(),
                r.process().trim(), r.quantity(), r.ratePerPiece(), r.expectedReturnDate());
        o = orders.saveAndFlush(o);
        o.setOrderNo(String.format("JW-%05d", o.getId()));
        return buildDetail(o);
    }

    @Transactional
    public OrderDetail dispatch(Long orderId, DispatchRequest req) {
        JobOrder order = lockOrder(orderId);               // serialise with other writers on this order
        Reconciliation rec = currentReconciliation(order);
        int remaining = order.getQuantity() - rec.dispatched();
        if (req.quantity() > remaining) {
            throw new BusinessRuleException("Cannot dispatch " + req.quantity() + " pieces: only " + remaining
                    + " of " + order.getQuantity() + " ordered pieces remain to be dispatched.");
        }
        String dc = req.dcNumber().trim().toUpperCase();
        if (dispatches.existsByDcNumber(dc)) {
            throw new ConflictException("Delivery challan number " + dc + " is already used.");
        }
        dispatches.save(new Dispatch(orderId, dc, req.dispatchDate(), req.quantity(), null, null));
        return buildDetail(order);
    }

    @Transactional
    public OrderDetail recordReturn(Long orderId, ReturnRequest req) {
        JobOrder order = lockOrder(orderId);
        Reconciliation rec = currentReconciliation(order);
        int total = req.accepted() + req.rejected() + req.rework() + req.scrap();
        if (total <= 0) {
            throw new BusinessRuleException("A return must contain at least one piece.");
        }
        if (total > rec.pending()) {
            throw new BusinessRuleException("Returned quantity (" + total + ") exceeds pending quantity ("
                    + rec.pending() + "). Reconciliation would break.");
        }
        returns.save(new JobReturn(orderId, req.returnDate(), req.accepted(), req.rejected(), req.rework(),
                req.scrap(), null, null));
        return buildDetail(order);
    }

    /** Appends a negating row that references the original; the original row is never touched. */
    @Transactional
    public OrderDetail reverse(Long orderId, ReversalRequest req) {
        JobOrder order = lockOrder(orderId);
        Reconciliation rec = currentReconciliation(order);
        LocalDate today = LocalDate.now(clock);
        String reason = req.reason().trim();

        if (req.entryType() == EntryType.DISPATCH) {
            Dispatch original = dispatches.findById(req.entryId())
                    .filter(d -> d.getOrderId().equals(orderId))
                    .orElseThrow(() -> new NotFoundException("Dispatch " + req.entryId() + " not found on this order."));
            if (original.getReversalOfId() != null) {
                throw new BusinessRuleException("A reversal entry cannot itself be reversed.");
            }
            if (dispatches.existsByReversalOfId(original.getId())) {
                throw new ConflictException("This dispatch has already been reversed.");
            }
            if (rec.dispatched() - original.getQuantity() < rec.processed()) {
                throw new BusinessRuleException("Cannot reverse this dispatch: returns already recorded exceed "
                        + "what would remain dispatched. Reverse the related returns first.");
            }
            dispatches.save(new Dispatch(orderId, null, today, -original.getQuantity(), original.getId(), reason));
        } else {
            JobReturn original = returns.findById(req.entryId())
                    .filter(r -> r.getOrderId().equals(orderId))
                    .orElseThrow(() -> new NotFoundException("Return " + req.entryId() + " not found on this order."));
            if (original.getReversalOfId() != null) {
                throw new BusinessRuleException("A reversal entry cannot itself be reversed.");
            }
            if (returns.existsByReversalOfId(original.getId())) {
                throw new ConflictException("This return has already been reversed.");
            }
            returns.save(new JobReturn(orderId, today, -original.getAccepted(), -original.getRejected(),
                    -original.getRework(), -original.getScrap(), original.getId(), reason));
        }
        return buildDetail(order);
    }

    // ------------------------------------------------------------------ queries

    @Transactional(readOnly = true)
    public OrderDetail getOrder(Long id) {
        JobOrder o = orders.findById(id).orElseThrow(() -> new NotFoundException("Order " + id + " not found."));
        return buildDetail(o);
    }

    @Transactional(readOnly = true)
    public List<OrderSummary> listOrders(OrderStatus status, String subcontractor, Boolean overdue, String search) {
        return allSummaries().stream()
                .filter(s -> status == null || s.status() == status)
                .filter(s -> overdue == null || s.overdue() == overdue)
                .filter(s -> blank(subcontractor) || contains(s.subcontractor(), subcontractor))
                .filter(s -> blank(search) || contains(s.orderNo(), search) || contains(s.item(), search)
                        || contains(s.subcontractor(), search) || contains(s.process(), search))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public DashboardSummary dashboard() {
        List<OrderSummary> all = allSummaries();
        int open = (int) all.stream().filter(s -> s.status() != OrderStatus.CLOSED).count();
        int overdue = (int) all.stream().filter(OrderSummary::overdue).count();
        int pieces = all.stream().mapToInt(s -> s.reconciliation().pending()).sum();
        Map<OrderStatus, Integer> counts = new EnumMap<>(OrderStatus.class);
        for (OrderStatus st : OrderStatus.values()) counts.put(st, 0);
        all.forEach(o -> counts.merge(o.status(), 1, Integer::sum));
        return new DashboardSummary(all.size(), open, overdue, pieces, counts);
    }

    // ------------------------------------------------------------------ helpers

    private JobOrder lockOrder(Long id) {
        return orders.findByIdForUpdate(id).orElseThrow(() -> new NotFoundException("Order " + id + " not found."));
    }

    private Reconciliation currentReconciliation(JobOrder o) {
        return ReconciliationCalculator.reconcile(o.getQuantity(),
                dispatches.findByOrderIdOrderByIdAsc(o.getId()), returns.findByOrderIdOrderByIdAsc(o.getId()));
    }

    private OrderSummary toSummary(JobOrder o, List<Dispatch> ds, List<JobReturn> rs) {
        Reconciliation rec = ReconciliationCalculator.reconcile(o.getQuantity(), ds, rs);
        OrderStatus status = ReconciliationCalculator.status(rec);
        boolean overdue = ReconciliationCalculator.overdue(status, o.getExpectedReturnDate(), LocalDate.now(clock));
        return new OrderSummary(o.getId(), o.getOrderNo(), o.getSubcontractor(), o.getItem(), o.getProcess(),
                o.getQuantity(), o.getRatePerPiece(), o.getExpectedReturnDate(), status, overdue, rec,
                o.getCreatedAt());
    }

    private List<OrderSummary> allSummaries() {
        Map<Long, List<Dispatch>> ds = dispatches.findAll().stream()
                .collect(Collectors.groupingBy(Dispatch::getOrderId));
        Map<Long, List<JobReturn>> rs = returns.findAll().stream()
                .collect(Collectors.groupingBy(JobReturn::getOrderId));
        return orders.findAll().stream()
                .sorted(Comparator.comparing(JobOrder::getId).reversed())
                .map(o -> toSummary(o, ds.getOrDefault(o.getId(), List.of()), rs.getOrDefault(o.getId(), List.of())))
                .collect(Collectors.toList());
    }

    private OrderDetail buildDetail(JobOrder o) {
        List<Dispatch> ds = dispatches.findByOrderIdOrderByIdAsc(o.getId());
        List<JobReturn> rs = returns.findByOrderIdOrderByIdAsc(o.getId());
        OrderSummary summary = toSummary(o, ds, rs);

        Set<Long> reversedDispatchIds = ds.stream().map(Dispatch::getReversalOfId).filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Set<Long> reversedReturnIds = rs.stream().map(JobReturn::getReversalOfId).filter(Objects::nonNull)
                .collect(Collectors.toSet());

        List<TimelineEntry> timeline = new ArrayList<>();
        for (Dispatch d : ds) {
            timeline.add(new TimelineEntry(d.getId(), EntryType.DISPATCH, d.getDispatchDate(), d.getCreatedAt(),
                    d.getDcNumber(), d.getQuantity(), null, null, null, null, d.getReversalOfId(),
                    reversedDispatchIds.contains(d.getId()), d.getReason()));
        }
        for (JobReturn r : rs) {
            timeline.add(new TimelineEntry(r.getId(), EntryType.RETURN, r.getReturnDate(), r.getCreatedAt(), null,
                    null, r.getAccepted(), r.getRejected(), r.getRework(), r.getScrap(), r.getReversalOfId(),
                    reversedReturnIds.contains(r.getId()), r.getReason()));
        }
        timeline.sort(Comparator.comparing(TimelineEntry::createdAt)
                .thenComparing(TimelineEntry::type).thenComparing(TimelineEntry::id));

        return new OrderDetail(summary, o.getQuantity() - summary.reconciliation().dispatched(), timeline);
    }

    private static boolean blank(String s) { return s == null || s.isBlank(); }

    private static boolean contains(String haystack, String needle) {
        return haystack.toLowerCase().contains(needle.trim().toLowerCase());
    }
}
