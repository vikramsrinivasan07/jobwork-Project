package com.jobwork.domain;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import org.hibernate.annotations.Immutable;

/** Immutable ledger row. A reversal stores the negated quantities and points at the original. */
@Entity
@Immutable
@Table(name = "job_returns")
public class JobReturn {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "order_id", nullable = false, updatable = false) private Long orderId;
    @Column(name = "return_date", nullable = false, updatable = false) private LocalDate returnDate;
    @Column(nullable = false, updatable = false) private int accepted;
    @Column(nullable = false, updatable = false) private int rejected;
    @Column(nullable = false, updatable = false) private int rework;
    @Column(nullable = false, updatable = false) private int scrap;
    @Column(name = "reversal_of_id", updatable = false) private Long reversalOfId;
    @Column(updatable = false) private String reason;
    @Column(name = "created_at", nullable = false, updatable = false) private LocalDateTime createdAt;

    protected JobReturn() {}

    public JobReturn(Long orderId, LocalDate returnDate, int accepted, int rejected, int rework, int scrap,
                     Long reversalOfId, String reason) {
        this.orderId = orderId;
        this.returnDate = returnDate;
        this.accepted = accepted;
        this.rejected = rejected;
        this.rework = rework;
        this.scrap = scrap;
        this.reversalOfId = reversalOfId;
        this.reason = reason;
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public Long getOrderId() { return orderId; }
    public LocalDate getReturnDate() { return returnDate; }
    public int getAccepted() { return accepted; }
    public int getRejected() { return rejected; }
    public int getRework() { return rework; }
    public int getScrap() { return scrap; }
    public Long getReversalOfId() { return reversalOfId; }
    public String getReason() { return reason; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public int total() { return accepted + rejected + rework + scrap; }
}
