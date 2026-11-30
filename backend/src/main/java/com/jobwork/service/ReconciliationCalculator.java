package com.jobwork.service;

import com.jobwork.domain.Dispatch;
import com.jobwork.domain.JobReturn;
import com.jobwork.domain.OrderStatus;
import com.jobwork.dto.Reconciliation;
import java.time.LocalDate;
import java.util.List;

/** All reconciliation / status rules live here as pure functions so they are trivially testable. */
public final class ReconciliationCalculator {
    private ReconciliationCalculator() {}

    public static Reconciliation reconcile(int ordered, List<Dispatch> dispatches, List<JobReturn> returns) {
        int dispatched = dispatches.stream().mapToInt(Dispatch::getQuantity).sum();
        int accepted = returns.stream().mapToInt(JobReturn::getAccepted).sum();
        int rejected = returns.stream().mapToInt(JobReturn::getRejected).sum();
        int rework = returns.stream().mapToInt(JobReturn::getRework).sum();
        int scrap = returns.stream().mapToInt(JobReturn::getScrap).sum();
        int pending = dispatched - (accepted + rejected + rework + scrap);
        // balanced is true only when nothing is over-returned; the service never allows a state where it is false.
        boolean balanced = pending >= 0 && accepted + rejected + rework + scrap + pending == dispatched;
        return new Reconciliation(ordered, dispatched, accepted, rejected, rework, scrap, pending, balanced);
    }

    /**
     * OPEN                 nothing dispatched
     * CLOSED               everything ordered was dispatched and nothing is pending
     * PARTIALLY_RETURNED   something has come back, order not closed
     * PARTIALLY_DISPATCHED some (not all) dispatched, nothing back yet
     * IN_PROCESS           everything dispatched, nothing back yet
     */
    public static OrderStatus status(Reconciliation r) {
        if (r.dispatched() == 0) return OrderStatus.OPEN;
        if (r.dispatched() == r.ordered() && r.pending() == 0) return OrderStatus.CLOSED;
        if (r.processed() > 0) return OrderStatus.PARTIALLY_RETURNED;
        if (r.dispatched() < r.ordered()) return OrderStatus.PARTIALLY_DISPATCHED;
        return OrderStatus.IN_PROCESS;
    }

    public static boolean overdue(OrderStatus status, LocalDate expectedReturn, LocalDate today) {
        return status != OrderStatus.CLOSED && expectedReturn.isBefore(today);
    }
}
