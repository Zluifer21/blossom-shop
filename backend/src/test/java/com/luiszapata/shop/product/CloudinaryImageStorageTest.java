package com.luiszapata.shop.product;

import com.luiszapata.shop.common.ImageStorageException;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.allOf;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class CloudinaryImageStorageTest {

    private static final Clock CLOCK = Clock.fixed(Instant.ofEpochSecond(1315060510), ZoneOffset.UTC);

    private final RestClient.Builder builder = RestClient.builder();
    private final MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
    private final ImageStorage storage =
            new CloudinaryImageStorage(builder, "cloudinary://key:abcd@demo", "shop", CLOCK);

    /** The worked example in Cloudinary's documentation. */
    @Test
    void signature_matchesTheDocumentedExample() {
        Map<String, String> params = Map.of("timestamp", "1315060510", "public_id", "sample_image",
                "eager", "w_400,h_300,c_pad|w_260,h_200,c_crop");

        assertThat(CloudinaryImageStorage.signature(params, "abcd"))
                .isEqualTo("bfd09f95f331f558cbd1320e67aa8d488770583e");
    }

    @Test
    void store_uploadsSignedAndReturnsTheSecureAddress() {
        server.expect(requestTo("https://api.cloudinary.com/v1_1/demo/image/upload"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(content().contentTypeCompatibleWith(MediaType.MULTIPART_FORM_DATA))
                .andRespond(withSuccess("{\"secure_url\":\"https://res.cloudinary.com/demo/v1/shop/products/7.png\"}",
                        MediaType.APPLICATION_JSON));

        assertThat(storage.store(7L, new byte[]{1}, "image/png"))
                .isEqualTo("https://res.cloudinary.com/demo/v1/shop/products/7.png");
        server.verify();
    }

    @Test
    void copy_sendsTheAddressAndKeepsAnExistingPhoto() {
        server.expect(requestTo("https://api.cloudinary.com/v1_1/demo/image/upload"))
                .andExpect(content().string(allOf(containsString("https://example.com/a.jpg"),
                        containsString("name=\"overwrite\""), containsString("false"))))
                .andRespond(withSuccess("{\"secure_url\":\"https://res.cloudinary.com/demo/a.jpg\"}",
                        MediaType.APPLICATION_JSON));

        assertThat(storage.copy(7L, "https://example.com/a.jpg")).isEqualTo("https://res.cloudinary.com/demo/a.jpg");
        server.verify();
    }

    @Test
    void store_whenCloudinaryFails_throwsWithoutTheSecret() {
        server.expect(requestTo("https://api.cloudinary.com/v1_1/demo/image/upload")).andRespond(withServerError());

        assertThatThrownBy(() -> storage.store(7L, new byte[]{1}, "image/png"))
                .isInstanceOf(ImageStorageException.class)
                .hasMessage("Cloudinary request failed");
    }

    @Test
    void anAddressPastedWithTheVariableNameIsAccepted() {
        new CloudinaryImageStorage(builder, " CLOUDINARY_URL=cloudinary://key:abcd@demo ", "shop", CLOCK);
    }

    @Test
    void anUnreadableAddressNeverShowsUpInTheError() {
        assertThatThrownBy(() -> new CloudinaryImageStorage(builder, "cloudinary://key:top secret@demo", "shop", CLOCK))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageNotContaining("top secret")
                .hasNoCause();
    }

    @Test
    void aMalformedAddressIsRejectedWithoutEchoingIt() {
        assertThatThrownBy(() -> new CloudinaryImageStorage(builder, "cloudinary://only-secret", "shop", CLOCK))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageNotContaining("only-secret");
    }
}
