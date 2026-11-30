package com.jobwork.dto;

/** accepted + rejected + rework + scrap + pending == dispatched, always. */
public record Reconciliation(int ordered, int dispatched, int accepted, int rejected, int rework, int scrap,
                             int pending, boolean balanced) {
    public int processed() { return accepted + rejected + rework + scrap; }
}
