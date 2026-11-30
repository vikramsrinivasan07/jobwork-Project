package com.jobwork.service;

/** Duplicate DC number, entry already reversed, etc. (HTTP 409). */
public class ConflictException extends RuntimeException {
    public ConflictException(String message) { super(message); }
}
