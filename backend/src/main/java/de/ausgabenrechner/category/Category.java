package de.ausgabenrechner.category;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "categories")
public class Category {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false, updatable = false)
    private Long userId;

    @Column(nullable = false, length = 50)
    private String name;

    /** Farbe als Hex-Wert, z. B. "#16a34a" */
    @Column(nullable = false, length = 7)
    private String color;

    /** Name eines Icons (lucide), z. B. "shopping-cart" */
    @Column(nullable = false, length = 30)
    private String icon;

    protected Category() {
    }

    public Category(Long userId, String name, String color, String icon) {
        this.userId = userId;
        this.name = name;
        this.color = color;
        this.icon = icon;
    }

    public Long getId() {
        return id;
    }

    public Long getUserId() {
        return userId;
    }

    public String getName() {
        return name;
    }

    public String getColor() {
        return color;
    }

    public String getIcon() {
        return icon;
    }

    public void update(String name, String color, String icon) {
        this.name = name;
        this.color = color;
        this.icon = icon;
    }
}
