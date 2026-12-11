package com.budgetproj.project.util;

import com.budgetproj.project.dto.TransactionFilter;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Builds the owner + filter predicate shared by expenses and incomes. */
public final class TransactionSpecs {

    private static final char ESCAPE = '!';

    private TransactionSpecs() {
    }

    /**
     * @param byCategory     apply the category filter (entities that have a "category" attribute)
     * @param keywordFields  attributes searched (case-insensitive "contains") for the keyword
     */
    public static <T> Specification<T> build(String email, TransactionFilter filter,
                                             boolean byCategory, String... keywordFields) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("user").get("email"), email));
            if (filter.from() != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.<LocalDate>get("date"), filter.from()));
            }
            if (filter.to() != null) {
                predicates.add(cb.lessThanOrEqualTo(root.<LocalDate>get("date"), filter.to()));
            }
            if (byCategory && filter.category() != null) {
                predicates.add(cb.equal(root.<String>get("category"), filter.category()));
            }
            if (filter.keyword() != null && keywordFields.length > 0) {
                String pattern = "%" + escapeLike(filter.keyword().toLowerCase(Locale.ROOT)) + "%";
                Predicate[] anyField = new Predicate[keywordFields.length];
                for (int i = 0; i < keywordFields.length; i++) {
                    anyField[i] = cb.like(cb.lower(root.<String>get(keywordFields[i])), pattern, ESCAPE);
                }
                predicates.add(cb.or(anyField));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private static String escapeLike(String value) {
        return value.replace("!", "!!").replace("%", "!%").replace("_", "!_");
    }
}
