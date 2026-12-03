package <base.package>.integrationtest.<layer>;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

/**
 * Integration tests of <what is tested>.
 *
 * <p>Boundary: real <exposure, serialization, validation, security, database with migrations>;
 * doubled <external HTTP server with WireMock, domain port if entry adapter only>.
 * Replace every <...> placeholder and reuse the project's existing test setup
 * (Testcontainers or Docker Compose, WireMock, security helpers).
 *
 * <p>Entry adapter: @SpringBootTest(webEnvironment = RANDOM_PORT) with RestClient or WebTestClient,
 * or @SpringBootTest with @AutoConfigureMockMvc; follow what the project already uses.
 */
@SpringBootTest
class <Subject>IT {

    @BeforeEach
    void reset() {
        // reset data and doubles so scenarios do not depend on order
    }

    @Test
    void <expectedBehavior>When<Condition>() {
        // ⚙️ Given
        <arrange data, external stubs, authenticated caller with the right scope>

        // 👉 When
        var response = <call the real entry point>;

        // ✅ Then
        assertThat(response.<status>()).isEqualTo(<expectedStatus>);
        <check the persisted effect or the published event (Awaitility for asynchronous code)>
    }

    @Test
    void <isForbidden>WhenCallerLacks<Scope>() {
        // ⚙️ Given
        <caller without the required role or scope>

        // 👉 When
        var response = <call the real entry point>;

        // ✅ Then
        assertThat(response.<status>()).isEqualTo(<403>);
        <check that nothing was persisted or published>
    }
}
