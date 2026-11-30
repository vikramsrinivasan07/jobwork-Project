package com.jobwork.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record ReturnRequest(
        @NotNull @PastOrPresent LocalDate returnDate,
        @NotNull @Min(0) @Max(1_000_000) Integer accepted,
        @NotNull @Min(0) @Max(1_000_000) Integer rejected,
        @NotNull @Min(0) @Max(1_000_000) Integer rework,
        @NotNull @Min(0) @Max(1_000_000) Integer scrap) {}
