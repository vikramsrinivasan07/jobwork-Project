package com.jobwork.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "job_orders")
public class JobOrder {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "order_no", nullable = false) private String orderNo;
    @Column(nullable = false) private String subcontractor;
    @Column(nullable = false) private String item;
    @Column(name = "process_name", nullable = false) private String process;
    @Column(nullable = false) private int quantity;
    @Column(name = "rate_per_piece", nullable = false) private BigDecimal ratePerPiece;
    @Column(name = "expected_return_date", nullable = false) private LocalDate expectedReturnDate;
    @Column(name = "created_at", nullable = false) private LocalDateTime createdAt;

    protected JobOrder() {}

    public JobOrder(String orderNo, String subcontractor, String item, String process, int quantity,
                    BigDecimal ratePerPiece, LocalDate expectedReturnDate) {
        this.orderNo = orderNo;
        this.subcontractor = subcontractor;
        this.item = item;
        this.process = process;
        this.quantity = quantity;
        this.ratePerPiece = ratePerPiece;
        this.expectedReturnDate = expectedReturnDate;
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public String getOrderNo() { return orderNo; }
    public void setOrderNo(String orderNo) { this.orderNo = orderNo; }
    public String getSubcontractor() { return subcontractor; }
    public String getItem() { return item; }
    public String getProcess() { return process; }
    public int getQuantity() { return quantity; }
    public BigDecimal getRatePerPiece() { return ratePerPiece; }
    public LocalDate getExpectedReturnDate() { return expectedReturnDate; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
