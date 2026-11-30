package com.jobwork.dto;

import com.jobwork.domain.OrderStatus;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record OrderSummary(Long id, String orderNo, String subcontractor, String item, String process,
                           int quantity, BigDecimal ratePerPiece, LocalDate expectedReturnDate,
                           OrderStatus status, boolean overdue, Reconciliation reconciliation,
                           LocalDateTime createdAt) {}
