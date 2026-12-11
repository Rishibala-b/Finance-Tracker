package com.budgetproj.project;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class ProjectApplicationTests {

    @Autowired
    private MockMvc mvc;

    private final ObjectMapper json = new ObjectMapper();

    // ---------- helpers ----------

    private String register(String email) throws Exception {
        MvcResult res = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Test User\",\"email\":\"" + email + "\",\"password\":\"secret123\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return "Bearer " + json.readTree(res.getResponse().getContentAsString()).get("token").asText();
    }

    private MockHttpServletRequestBuilder withBody(MockHttpServletRequestBuilder request, String token, String body) {
        return request.header("Authorization", token).contentType(MediaType.APPLICATION_JSON).content(body);
    }

    private long create(String token, String path, String body) throws Exception {
        MvcResult res = mvc.perform(withBody(post(path), token, body)).andExpect(status().isOk()).andReturn();
        return json.readTree(res.getResponse().getContentAsString()).get("id").asLong();
    }

    private static String expense(String title, String amount, String category, String date) {
        return "{\"title\":\"" + title + "\",\"amount\":" + amount + ",\"category\":\"" + category
                + "\",\"date\":\"" + date + "\"}";
    }

    // ---------- auth / user ----------

    @Test
    void authValidationLoginAndProfile() throws Exception {
        String token = register("login@test.com");
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"A\",\"email\":\"login@test.com\",\"password\":\"secret123\"}")).andExpect(status().isBadRequest());
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"noname@test.com\",\"password\":\"secret123\"}")).andExpect(status().isBadRequest());
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"A\",\"email\":\"nope\",\"password\":\"secret123\"}")).andExpect(status().isBadRequest());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"login@test.com\",\"password\":\"wrong\"}")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"ghost@test.com\",\"password\":\"x\"}")).andExpect(status().isNotFound());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"login@test.com\",\"password\":\"secret123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.name").value("Test User"));
        mvc.perform(get("/api/users/me").header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Test User"))
                .andExpect(jsonPath("$.email").value("login@test.com"));
    }

    @Test
    void protectedEndpointsRequireAuthentication() throws Exception {
        for (String path : new String[]{"/api/expenses", "/api/incomes", "/api/budgets", "/api/recurring",
                "/api/summary", "/api/users/me", "/api/expenses/export"}) {
            mvc.perform(get(path)).andExpect(status().isUnauthorized());
        }
    }

    // ---------- expenses ----------

    @Test
    void expenseCrudIsScopedToOwnerAndUsesExactMoney() throws Exception {
        String alice = register("alice@test.com");
        String bob = register("bob@test.com");

        long id = create(alice, "/api/expenses", expense("Lunch", "120.50", "Food", "2025-03-14"));
        mvc.perform(get("/api/expenses/" + id).header("Authorization", alice))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.amount").value(120.5))
                .andExpect(jsonPath("$.date").value("2025-03-14"));

        // invalid input
        for (String bad : new String[]{
                "{\"title\":\"\",\"amount\":5,\"category\":\"Food\"}",
                expense("X", "0", "Food", "2025-03-14"),
                expense("X", "-3", "Food", "2025-03-14"),
                expense("X", "1.999", "Food", "2025-03-14"),
                expense("X", "99999999999", "Food", "2025-03-14"),
                "{\"title\":\"X\",\"category\":\"Food\"}"}) {
            mvc.perform(withBody(post("/api/expenses"), alice, bad)).andExpect(status().isBadRequest());
        }

        // Bob sees nothing and can neither read, edit nor delete Alice's expense
        mvc.perform(get("/api/expenses").header("Authorization", bob))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(0));
        mvc.perform(get("/api/expenses/" + id).header("Authorization", bob)).andExpect(status().isNotFound());
        mvc.perform(withBody(put("/api/expenses/" + id), bob, expense("Hack", "1", "Food", "2025-03-14")))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/expenses/" + id).header("Authorization", bob)).andExpect(status().isNotFound());

        mvc.perform(withBody(put("/api/expenses/" + id), alice, expense("Dinner", "300", "Food", "2025-03-15")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.title").value("Dinner"));
        mvc.perform(delete("/api/expenses/" + id).header("Authorization", alice)).andExpect(status().isOk());
        mvc.perform(get("/api/expenses").header("Authorization", alice))
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    @Test
    void filtersPaginationSummaryAndCsvExport() throws Exception {
        String token = register("filters@test.com");
        create(token, "/api/expenses", expense("Lunch", "100", "Food", "2025-03-10"));
        create(token, "/api/expenses", expense("Taxi", "50.25", "Transport", "2025-03-11"));
        create(token, "/api/expenses", expense("Lunch, \\\"special\\\"", "25", "Food", "2025-04-02"));

        mvc.perform(get("/api/expenses").param("month", "2025-03").header("Authorization", token))
                .andExpect(jsonPath("$.totalElements").value(2));
        mvc.perform(get("/api/expenses").param("category", "Food").header("Authorization", token))
                .andExpect(jsonPath("$.totalElements").value(2));
        mvc.perform(get("/api/expenses").param("q", "TAXI").header("Authorization", token))
                .andExpect(jsonPath("$.totalElements").value(1));
        mvc.perform(get("/api/expenses").param("from", "2025-03-11").param("to", "2025-04-30").header("Authorization", token))
                .andExpect(jsonPath("$.totalElements").value(2));
        mvc.perform(get("/api/expenses").param("q", "%").header("Authorization", token))
                .andExpect(jsonPath("$.totalElements").value(0)); // '%' is searched literally, not as a wildcard
        mvc.perform(get("/api/expenses").param("month", "2025-03").param("size", "1").param("page", "1")
                        .header("Authorization", token))
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.totalPages").value(2));
        mvc.perform(get("/api/expenses").param("month", "March").header("Authorization", token))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/expenses").param("from", "2025-05-01").param("to", "2025-01-01").header("Authorization", token))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/expenses").param("from", "not-a-date").header("Authorization", token))
                .andExpect(status().isBadRequest());

        mvc.perform(get("/api/expenses/summary").param("category", "Food").header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(125.0))
                .andExpect(jsonPath("$.count").value(2))
                .andExpect(jsonPath("$.byMonth.length()").value(2))
                .andExpect(jsonPath("$.byCategory[0].category").value("Food"));

        MvcResult csv = mvc.perform(get("/api/expenses/export").param("month", "2025-03").header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", "attachment; filename=\"expenses.csv\""))
                .andReturn();
        String body = csv.getResponse().getContentAsString(StandardCharsets.UTF_8);
        assertTrue(body.contains("Date,Title,Category,Amount,Description,Recurring"));
        assertTrue(body.contains("2025-03-11,Taxi,Transport,50.25"));
        assertFalse(body.contains("2025-04-02")); // respects the month filter
    }

    // ---------- income & savings ----------

    @Test
    void incomeCrudAndSavings() throws Exception {
        String token = register("income@test.com");
        String other = register("income-other@test.com");
        long id = create(token, "/api/incomes", "{\"source\":\"Salary\",\"amount\":5000,\"date\":\"2025-03-01\"}");
        create(token, "/api/incomes", "{\"source\":\"Freelance\",\"amount\":250.75,\"date\":\"2025-02-01\"}");
        create(token, "/api/expenses", expense("Rent", "1200.50", "Bills", "2025-03-05"));

        mvc.perform(withBody(post("/api/incomes"), token, "{\"source\":\"\",\"amount\":10}")).andExpect(status().isBadRequest());
        mvc.perform(withBody(post("/api/incomes"), token, "{\"source\":\"X\",\"amount\":0}")).andExpect(status().isBadRequest());

        mvc.perform(get("/api/incomes").param("month", "2025-03").header("Authorization", token))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].source").value("Salary"));
        mvc.perform(delete("/api/incomes/" + id).header("Authorization", other)).andExpect(status().isNotFound());

        mvc.perform(get("/api/summary").param("month", "2025-03").header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.monthIncome").value(5000.0))
                .andExpect(jsonPath("$.monthExpenses").value(1200.5))
                .andExpect(jsonPath("$.monthSavings").value(3799.5))
                .andExpect(jsonPath("$.totalIncome").value(5250.75))
                .andExpect(jsonPath("$.savings").value(4050.25));
        mvc.perform(get("/api/summary/monthly").param("months", "3").header("Authorization", token))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(3));

        mvc.perform(withBody(put("/api/incomes/" + id), token, "{\"source\":\"Salary\",\"amount\":5100,\"date\":\"2025-03-01\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.amount").value(5100.0));
        mvc.perform(delete("/api/incomes/" + id).header("Authorization", token)).andExpect(status().isOk());
    }

    // ---------- budgets ----------

    @Test
    void budgetProgressWarnsAndFlagsOverspending() throws Exception {
        String token = register("budget@test.com");
        mvc.perform(withBody(post("/api/budgets"), token, "{\"category\":\"Food\",\"monthlyLimit\":100}")).andExpect(status().isOk());
        mvc.perform(withBody(post("/api/budgets"), token, "{\"category\":\"Food\",\"monthlyLimit\":100}")).andExpect(status().isOk()); // upsert
        mvc.perform(withBody(post("/api/budgets"), token, "{\"category\":\"Bills\",\"monthlyLimit\":1000}")).andExpect(status().isOk());
        mvc.perform(withBody(post("/api/budgets"), token, "{\"category\":\"Bills\",\"monthlyLimit\":-5}")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/budgets").header("Authorization", token)).andExpect(jsonPath("$.length()").value(2));

        create(token, "/api/expenses", expense("Groceries", "85", "Food", "2025-03-03"));
        mvc.perform(get("/api/budgets/progress").param("month", "2025-03").header("Authorization", token))
                .andExpect(jsonPath("$[?(@.category=='Food')].status").value("WARNING"))
                .andExpect(jsonPath("$[?(@.category=='Food')].percentUsed").value(85.0))
                .andExpect(jsonPath("$[?(@.category=='Bills')].status").value("OK"));

        create(token, "/api/expenses", expense("Party", "30", "Food", "2025-03-04"));
        mvc.perform(get("/api/budgets/progress").param("month", "2025-03").header("Authorization", token))
                .andExpect(jsonPath("$[?(@.category=='Food')].status").value("EXCEEDED"))
                .andExpect(jsonPath("$[?(@.category=='Food')].remaining").value(-15.0));
        mvc.perform(get("/api/budgets/progress").param("month", "2025-02").header("Authorization", token))
                .andExpect(jsonPath("$[?(@.category=='Food')].status").value("OK"));
    }

    // ---------- recurring ----------

    @Test
    void recurringExpensesAreGeneratedOnceWithoutDuplicates() throws Exception {
        String token = register("recurring@test.com");
        LocalDate today = LocalDate.now();

        MvcResult created = mvc.perform(withBody(post("/api/recurring"), token,
                        "{\"title\":\"Gym\",\"amount\":30,\"category\":\"Health\",\"frequency\":\"DAILY\",\"startDate\":\""
                                + today.minusDays(2) + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        long ruleId = json.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        // the three due occurrences (start, +1, +2 days) exist, and listing again never adds more
        for (int i = 0; i < 3; i++) {
            mvc.perform(get("/api/expenses").param("q", "Gym").header("Authorization", token))
                    .andExpect(jsonPath("$.totalElements").value(3))
                    .andExpect(jsonPath("$.content[0].recurringExpenseId").value(ruleId));
        }
        mvc.perform(get("/api/recurring").header("Authorization", token))
                .andExpect(jsonPath("$[0].nextRunDate").value(today.plusDays(1).toString()))
                .andExpect(jsonPath("$[0].status").value("ACTIVE"));

        // weekly rule from 3 weeks ago that ended last week -> 3 entries, rule marked ENDED
        mvc.perform(withBody(post("/api/recurring"), token,
                        "{\"title\":\"Magazine\",\"amount\":5.5,\"category\":\"Others\",\"frequency\":\"WEEKLY\",\"startDate\":\""
                                + today.minusWeeks(3) + "\",\"endDate\":\"" + today.minusWeeks(1) + "\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("ENDED"));
        mvc.perform(get("/api/expenses").param("q", "Magazine").header("Authorization", token))
                .andExpect(jsonPath("$.totalElements").value(3));

        // validation
        mvc.perform(withBody(post("/api/recurring"), token,
                "{\"title\":\"X\",\"amount\":1,\"category\":\"Food\",\"frequency\":\"HOURLY\"}")).andExpect(status().isBadRequest());
        mvc.perform(withBody(post("/api/recurring"), token,
                "{\"title\":\"X\",\"amount\":1,\"category\":\"Food\",\"frequency\":\"DAILY\",\"startDate\":\"2025-05-01\",\"endDate\":\"2025-04-01\"}"))
                .andExpect(status().isBadRequest());

        // pause, then delete: generated expenses stay
        mvc.perform(withBody(put("/api/recurring/" + ruleId), token,
                        "{\"title\":\"Gym\",\"amount\":35,\"category\":\"Health\",\"status\":\"PAUSED\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PAUSED"));
        mvc.perform(delete("/api/recurring/" + ruleId).header("Authorization", token)).andExpect(status().isOk());
        mvc.perform(get("/api/expenses").param("q", "Gym").header("Authorization", token))
                .andExpect(jsonPath("$.totalElements").value(3));
        mvc.perform(delete("/api/recurring/" + ruleId).header("Authorization", register("recurring-other@test.com")))
                .andExpect(status().isNotFound());
    }
}
