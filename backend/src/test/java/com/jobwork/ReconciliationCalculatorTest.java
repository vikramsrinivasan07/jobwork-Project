package com.jobwork;

import static org.junit.jupiter.api.Assertions.*;

import com.jobwork.domain.*;
import com.jobwork.dto.Reconciliation;
import com.jobwork.service.ReconciliationCalculator;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;

class ReconciliationCalculatorTest {
    private static Dispatch d(int qty) { return new Dispatch(1L, "X", LocalDate.now(), qty, null, null); }
    private static JobReturn r(int a, int rj, int rw, int s) { return new JobReturn(1L, LocalDate.now(), a, rj, rw, s, null, null); }

    @Test
    void statusIsDerivedFromQuantities() {
        assertEquals(OrderStatus.OPEN, status(100, List.of(), List.of()));
        assertEquals(OrderStatus.PARTIALLY_DISPATCHED, status(100, List.of(d(40)), List.of()));
        assertEquals(OrderStatus.IN_PROCESS, status(100, List.of(d(100)), List.of()));
        assertEquals(OrderStatus.PARTIALLY_RETURNED, status(100, List.of(d(100)), List.of(r(50, 0, 0, 0))));
        assertEquals(OrderStatus.CLOSED, status(100, List.of(d(100)), List.of(r(90, 5, 3, 2))));
    }

    @Test
    void identityHoldsIncludingReversals() {
        Reconciliation rec = ReconciliationCalculator.reconcile(100,
                List.of(d(100)), List.of(r(40, 5, 3, 2), r(-40, -5, -3, -2), r(10, 0, 0, 0)));
        assertEquals(rec.dispatched(), rec.accepted() + rec.rejected() + rec.rework() + rec.scrap() + rec.pending());
        assertEquals(90, rec.pending());
        assertTrue(rec.balanced());
    }

    @Test
    void overdueOnlyWhenPastDueAndNotClosed() {
        LocalDate today = LocalDate.of(2026, 6, 10);
        assertTrue(ReconciliationCalculator.overdue(OrderStatus.IN_PROCESS, today.minusDays(1), today));
        assertFalse(ReconciliationCalculator.overdue(OrderStatus.IN_PROCESS, today, today));
        assertFalse(ReconciliationCalculator.overdue(OrderStatus.CLOSED, today.minusDays(30), today));
    }

    private static OrderStatus status(int ordered, List<Dispatch> ds, List<JobReturn> rs) {
        return ReconciliationCalculator.status(ReconciliationCalculator.reconcile(ordered, ds, rs));
    }
}
