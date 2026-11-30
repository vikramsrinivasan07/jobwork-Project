package com.jobwork.dto;

import com.jobwork.domain.EntryType;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** Dispatch rows fill quantity; return rows fill accepted/rejected/rework/scrap. Reversals carry negative numbers. */
public record TimelineEntry(Long id, EntryType type, LocalDate date, LocalDateTime createdAt, String dcNumber,
                            Integer quantity, Integer accepted, Integer rejected, Integer rework, Integer scrap,
                            Long reversalOfId, boolean reversed, String reason) {}
