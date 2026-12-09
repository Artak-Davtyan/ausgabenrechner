package de.ausgabenrechner.expense;

import de.ausgabenrechner.category.Category;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "expenses")
public class Expense {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false, updatable = false)
    private Long userId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    /** Wofür bzw. wo, z. B. "Rewe" oder "Netflix" */
    @Column(nullable = false, length = 100)
    private String description;

    /** Betrag in Cent. */
    @Column(name = "amount_cents", nullable = false)
    private long amountCents;

    @Column(name = "expense_date", nullable = false)
    private LocalDate date;

    @Column(length = 500)
    private String note;

    /** Eindeutige Kennung der Buchung aus dem Import, z. B. "sparkasse:3f9a…"; null bei manueller Eingabe */
    @Column(name = "import_key", length = 64, updatable = false)
    private String importKey;

    /** Zahlungsempfänger, wie er im Import erkannt wurde, z. B. "Rewe" */
    @Column(name = "import_payee", length = 100, updatable = false)
    private String importPayee;

    /** Über PayPal bezahlt (aus PayPal-Export oder als PayPal-Lastschrift im Bank-Export) */
    @Column(name = "via_paypal", nullable = false, updatable = false)
    private boolean viaPaypal;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Expense() {
    }

    public Expense(Long userId, Category category, String description, long amountCents, LocalDate date, String note) {
        this.userId = userId;
        this.category = category;
        this.description = description;
        this.amountCents = amountCents;
        this.date = date;
        this.note = note;
    }

    /** Neue Ausgabe aus einem Import. */
    public static Expense imported(Long userId, Category category, String description, long amountCents, LocalDate date,
                                   String note, String importKey, String importPayee, boolean viaPaypal) {
        Expense expense = new Expense(userId, category, description, amountCents, date, note);
        expense.importKey = importKey;
        expense.importPayee = importPayee;
        expense.viaPaypal = viaPaypal;
        return expense;
    }

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

    public void update(Category category, String description, long amountCents, LocalDate date, String note) {
        this.category = category;
        this.description = description;
        this.amountCents = amountCents;
        this.date = date;
        this.note = note;
    }

    public Long getId() {
        return id;
    }

    public Long getUserId() {
        return userId;
    }

    public Category getCategory() {
        return category;
    }

    public String getDescription() {
        return description;
    }

    public long getAmountCents() {
        return amountCents;
    }

    public LocalDate getDate() {
        return date;
    }

    public String getNote() {
        return note;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public String getImportKey() {
        return importKey;
    }

    public String getImportPayee() {
        return importPayee;
    }

    public boolean isViaPaypal() {
        return viaPaypal;
    }
}
