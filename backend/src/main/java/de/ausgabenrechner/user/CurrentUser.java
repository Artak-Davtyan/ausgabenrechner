package de.ausgabenrechner.user;

/**
 * Liefert die ID des Nutzers, dem die aktuelle Anfrage gehört.
 * Alle Datenzugriffe werden auf diese ID eingeschränkt.
 */
public interface CurrentUser {

    long id();
}
