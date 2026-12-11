package com.budgetproj.project.services;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Generates due recurring expenses for every user at startup and daily after midnight.
 * Users also get theirs generated on demand when they open the dashboard.
 */
@Component
public class RecurringExpenseScheduler {

    private static final Logger log = LoggerFactory.getLogger(RecurringExpenseScheduler.class);

    private final RecurringExpenseService recurringService;

    public RecurringExpenseScheduler(RecurringExpenseService recurringService) {
        this.recurringService = recurringService;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onStartup() {
        generateForAllUsers();
    }

    @Scheduled(cron = "0 10 0 * * *")
    public void daily() {
        generateForAllUsers();
    }

    private void generateForAllUsers() {
        int created = 0;
        for (String email : recurringService.emailsWithDueRules()) {
            try {
                created += recurringService.generateDueFor(email);
            } catch (RuntimeException ex) {
                log.error("Could not generate recurring expenses for one user", ex);
            }
        }
        if (created > 0) {
            log.info("Generated {} recurring expense(s)", created);
        }
    }
}
