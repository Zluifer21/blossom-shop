package com.luiszapata.shop.product;

import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;

class ImageTypeTest {

    private static byte[] ascii(String text) {
        return text.getBytes(StandardCharsets.ISO_8859_1);
    }

    @Test
    void detect_recognizesTheAcceptedFormatsByTheirFirstBytes() {
        assertThat(ImageType.detect(ascii("\u00ff\u00d8\u00ff\u00e0"))).contains("image/jpeg");
        assertThat(ImageType.detect(ascii("\u0089PNG\r\n\u001a\n"))).contains("image/png");
        assertThat(ImageType.detect(ascii("RIFF0000WEBP"))).contains("image/webp");
    }

    @Test
    void detect_rejectsAnythingElse() {
        assertThat(ImageType.detect(new byte[0])).isEmpty();
        assertThat(ImageType.detect(ascii("<svg></svg>"))).isEmpty();
        assertThat(ImageType.detect(ascii("RIFF0000WAVE"))).isEmpty(); // a RIFF file that isn't a picture
        assertThat(ImageType.detect(ascii("RIFF"))).isEmpty();
    }
}
