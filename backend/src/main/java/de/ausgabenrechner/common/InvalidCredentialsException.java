package de.ausgabenrechner.common;

/** E-Mail oder Passwort beim Login falsch (HTTP 401). */
public class InvalidCredentialsException extends RuntimeException {

    public InvalidCredentialsException() {
        super("E-Mail oder Passwort falsch");
    }
}
