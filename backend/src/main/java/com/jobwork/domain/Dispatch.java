package com.jobwork.domain;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import org.hibernate.annotations.Immutable;

/** Immutable ledger row. Negative quantity + reversalOfId marks a reversal entry. */
@Entity
@Immutable
@Table(name = "dispatches")
public class Dispatch {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "order_id", nullable = false, updatable = false) private Long orderId;
    @Column(name = "dc_number", updatable = false) private String dcNumber;
    @Column(name = "dispatch_date", nullable = false, updatable = false) private LocalDate dispatchDate;
    @Column(nullable = false, updatable = false) private int quantity;
    @Column(name = "reversal_of_id", updatable = false) private Long reversalOfId;
    @Column(updatable = false) private String reason;
    @Column(name = "created_at", nullable = false, updatable = false) private LocalDateTime createdAt;

    protected Dispatch() {}

    public Dispatch(Long orderId, String dcNumber, LocalDate dispatchDate, int quantity, Long reversalOfId, String reason) {
        this.orderId = orderId;
        this.dcNumber = dcNumber;
        this.dispatchDate = dispatchDate;
        this.quantity = quantity;
        this.reversalOfId = reversalOfId;
        this.reason = reason;
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public Long getOrderId() { return orderId; }
    public String getDcNumber() { return dcNumber; }
    public LocalDate getDispatchDate() { return dispatchDate; }
    public int getQuantity() { return quantity; }
    public Long getReversalOfId() { return reversalOfId; }
    public String getReason() { return reason; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
