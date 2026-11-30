package com.jobwork.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public record CreateOrderRequest(
        @NotBlank @Size(max = 120) String subcontractor,
        @NotBlank @Size(max = 120) String item,
        @NotBlank @Size(max = 120) String process,
        @NotNull @Min(1) @Max(1_000_000) Integer quantity,
        @NotNull @DecimalMin("0.01") @Digits(integer = 10, fraction = 2) BigDecimal ratePerPiece,
        @NotNull LocalDate expectedReturnDate) {}
