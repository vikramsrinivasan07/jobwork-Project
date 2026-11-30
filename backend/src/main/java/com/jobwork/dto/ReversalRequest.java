package com.jobwork.dto;

import com.jobwork.domain.EntryType;
import jakarta.validation.constraints.*;

public record ReversalRequest(
        @NotNull EntryType entryType,
        @NotNull Long entryId,
        @NotBlank @Size(max = 255) String reason) {}
