package <base.package>.unittest.<layer>.<productionclassinlowercase>;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

import org.assertj.core.api.ThrowableAssert.ThrowingCallable;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/**
 * Unit tests of {@code <ProductionClass>.<method>} (one class per tested public method).
 * Replace every <...> placeholder; control the clock, randomness and identifiers.
 */
@ExtendWith(MockitoExtension.class)
class <Method>Test {

    @Mock
    private <Dependency> dependency;

    private <ProductionClass> underTest;

    @BeforeEach
    void setUp() {
        // explicit construction: a constructor change breaks the test instead of failing silently
        underTest = new <ProductionClass>(dependency);
    }

    @Test
    void <expectedBehavior>When<Condition>() {
        // ⚙️ Given
        when(dependency.<call>(<args>)).thenReturn(<value>);

        // 👉 When
        var result = underTest.<method>(<input>);

        // ✅ Then
        assertThat(result).isEqualTo(<expected>);
    }

    @Test
    void <throwsError>When<InvalidCondition>() {
        // ⚙️ Given
        var input = <invalidInput>;

        // 👉 When
        ThrowingCallable call = () -> underTest.<method>(input);

        // ✅ Then
        assertThatThrownBy(call).isInstanceOf(<BusinessException>.class);
    }
}
