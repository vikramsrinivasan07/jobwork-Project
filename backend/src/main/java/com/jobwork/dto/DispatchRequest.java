package com.jobwork.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record DispatchRequest(
        @NotBlank @Size(max = 40) String dcNumber,
        @NotNull @PastOrPresent LocalDate dispatchDate,
        @NotNull @Min(1) @Max(1_000_000) Integer quantity) {}
