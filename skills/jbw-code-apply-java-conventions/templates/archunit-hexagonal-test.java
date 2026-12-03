package <base.package>.unittest.architecture;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.library.Architectures.onionArchitecture;

import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

/**
 * Architecture rules of a hexagonal component. Add only with the user's agreement, and replace
 * every <...> placeholder with the component's real packages (domain, api-* and spi-* adapters);
 * remove the adapters the component does not have.
 * Multi-module component: put this test in the application module, the only one that sees every
 * module; the domain module's pom already keeps frameworks out, these rules guard the rest.
 * Architecture tests declare rules, not scenarios: no Given, When, Then markers here.
 */
@AnalyzeClasses(packages = "<base.package>", importOptions = ImportOption.DoNotIncludeTests.class)
class HexagonalArchitectureTest {

    @ArchTest
    static final ArchRule domain_has_no_framework_or_adapter_dependency = noClasses()
        .that()
        .resideInAPackage("<base.package>.domain..")
        .should()
        .dependOnClassesThat()
        .resideInAnyPackage(
            "org.springframework..",
            "jakarta.persistence..",
            "feign..",
            "<base.package>.api..",
            "<base.package>.spi..")
        .because("the domain stays free of frameworks, transport DTOs and adapters");

    @ArchTest
    static final ArchRule dependencies_point_to_the_domain = onionArchitecture()
        .domainModels("<base.package>.domain.model..")
        .domainServices("<base.package>.domain.service..", "<base.package>.domain.port..")
        .applicationServices("<base.package>.application..")
        .adapter("api-rest", "<base.package>.api.rest..")
        .adapter("api-kafka", "<base.package>.api.kafka..")
        .adapter("spi-jpa", "<base.package>.spi.jpa..")
        .adapter("spi-kafka", "<base.package>.spi.kafka..");

    @ArchTest
    static final ArchRule ports_are_domain_interfaces = classes()
        .that()
        .haveSimpleNameEndingWith("DomainApi")
        .or()
        .haveSimpleNameEndingWith("DomainSpi")
        .should()
        .beInterfaces()
        .andShould()
        .resideInAPackage("<base.package>.domain..");
}
