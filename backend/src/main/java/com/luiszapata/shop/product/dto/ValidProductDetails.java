package com.luiszapata.shop.product.dto;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** Physical products need a weight and digital products a license type. */
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = ValidProductDetails.Validator.class)
public @interface ValidProductDetails {

    String message() default "Invalid product details";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};

    class Validator implements ConstraintValidator<ValidProductDetails, ProductRequest> {

        @Override
        public boolean isValid(ProductRequest request, ConstraintValidatorContext context) {
            if (request == null || request.type() == null) {
                return true; // @NotNull on type reports that case
            }
            return switch (request.type()) {
                case PHYSICAL -> request.weightKg() != null
                        || fail(context, "weightKg", "is required for physical products");
                case DIGITAL -> (request.licenseType() != null && !request.licenseType().isBlank())
                        || fail(context, "licenseType", "is required for digital products");
            };
        }

        private static boolean fail(ConstraintValidatorContext context, String field, String message) {
            context.disableDefaultConstraintViolation();
            context.buildConstraintViolationWithTemplate(message).addPropertyNode(field).addConstraintViolation();
            return false;
        }
    }
}
