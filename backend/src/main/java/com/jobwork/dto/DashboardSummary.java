package com.jobwork.dto;

import com.jobwork.domain.OrderStatus;
import java.util.Map;

/** openOrders = every order that is not Closed. statusCounts has one entry per status (0 if none). */
public record DashboardSummary(int totalOrders, int openOrders, int overdueOrders, int piecesWithSubcontractors,
                               Map<OrderStatus, Integer> statusCounts) {}
