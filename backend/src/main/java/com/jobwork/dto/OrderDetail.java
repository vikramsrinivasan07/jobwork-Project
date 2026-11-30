package com.jobwork.dto;

import java.util.List;

public record OrderDetail(OrderSummary order, int remainingToDispatch, List<TimelineEntry> timeline) {}
