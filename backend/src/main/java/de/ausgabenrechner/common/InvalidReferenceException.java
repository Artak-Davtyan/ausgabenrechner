package de.ausgabenrechner.common;

/** Verweis auf ein nicht vorhandenes Objekt in der Anfrage (HTTP 400). */
public class InvalidReferenceException extends RuntimeException {

    public InvalidReferenceException(String message) {
        super(message);
    }
}
