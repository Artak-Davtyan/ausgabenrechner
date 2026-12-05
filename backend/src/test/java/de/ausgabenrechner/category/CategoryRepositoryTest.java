package de.ausgabenrechner.category;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import de.ausgabenrechner.RepositoryTest;
import de.ausgabenrechner.user.User;
import de.ausgabenrechner.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;

@RepositoryTest
class CategoryRepositoryTest {

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private UserRepository userRepository;

    @Test
    void standardnutzerHatDieStandardkategorien() {
        User standard = userRepository.findByEmailIgnoreCase("standard@ausgabenrechner.local").orElseThrow();

        assertThat(categoryRepository.findByUserIdOrderByNameAsc(standard.getId()))
                .extracting(Category::getName)
                .containsExactly("Abos", "Entertainment", "Lebensmittel", "Mobilität",
                        "Sonstiges", "Takeout", "Wohnen");
    }

    @Test
    void kategorienSindProNutzerGetrennt() {
        User a = userRepository.save(new User("a@example.com"));
        User b = userRepository.save(new User("b@example.com"));
        Category kategorieVonA = categoryRepository.save(new Category(a.getId(), "Hobby"));

        assertThat(categoryRepository.findByIdAndUserId(kategorieVonA.getId(), a.getId())).isPresent();
        assertThat(categoryRepository.findByIdAndUserId(kategorieVonA.getId(), b.getId())).isEmpty();
        assertThat(categoryRepository.findByUserIdOrderByNameAsc(b.getId())).isEmpty();
    }

    @Test
    void nameIstProNutzerEindeutigOhneGrossKleinschreibung() {
        User a = userRepository.save(new User("a@example.com"));
        User b = userRepository.save(new User("b@example.com"));
        categoryRepository.save(new Category(a.getId(), "Hobby"));

        assertThat(categoryRepository.existsByUserIdAndNameIgnoreCase(a.getId(), "HOBBY")).isTrue();
        assertThat(categoryRepository.existsByUserIdAndNameIgnoreCase(b.getId(), "Hobby")).isFalse();

        assertThatThrownBy(() -> categoryRepository.saveAndFlush(new Category(a.getId(), "hobby")))
                .isInstanceOf(DataIntegrityViolationException.class);
    }
}
