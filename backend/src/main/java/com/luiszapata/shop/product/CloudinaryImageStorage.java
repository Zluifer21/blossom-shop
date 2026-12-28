package com.luiszapata.shop.product;

import com.luiszapata.shop.common.ImageStorageException;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.util.HexFormat;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

/**
 * Keeps photos in Cloudinary through its signed upload API.
 *
 * @see <a href="https://cloudinary.com/documentation/authentication_signatures">Request signatures</a>
 */
public class CloudinaryImageStorage implements ImageStorage {

    private final RestClient http;
    private final String apiKey;
    private final String apiSecret;
    private final String folder;
    private final Clock clock;

    /** @param url as Cloudinary gives it: cloudinary://api_key:api_secret@cloud_name */
    public CloudinaryImageStorage(RestClient.Builder builder, String url, String folder, Clock clock) {
        URI uri = parse(url);
        String credentials = uri.getUserInfo();
        if (!"cloudinary".equals(uri.getScheme()) || uri.getHost() == null
                || credentials == null || !credentials.contains(":")) {
            // The value is not echoed, because it holds the secret.
            throw new IllegalStateException("CLOUDINARY_URL must look like cloudinary://key:secret@cloud_name");
        }
        String[] parts = credentials.split(":", 2);
        this.apiKey = parts[0];
        this.apiSecret = parts[1];
        this.folder = folder;
        this.clock = clock;
        this.http = builder.baseUrl("https://api.cloudinary.com/v1_1/" + uri.getHost() + "/image").build();
    }

    /** Accepts the line as Cloudinary's dashboard shows it, with or without the variable name. */
    private static URI parse(String url) {
        try {
            return URI.create(url.trim().replaceFirst("^CLOUDINARY_URL=", ""));
        } catch (IllegalArgumentException e) {
            // Neither the message nor the cause is kept: both repeat the whole value, secret included.
            return URI.create("invalid:address");
        }
    }

    @Override
    public String store(Long productId, byte[] content, String contentType) {
        MultiValueMap<String, Object> form = signed(new TreeMap<>(Map.of(
                "public_id", publicId(productId), "overwrite", "true", "invalidate", "true")));
        form.add("file", new ByteArrayResource(content) {
            @Override
            public String getFilename() {
                return "photo"; // without a file name the part isn't treated as a file
            }
        });
        return upload(form);
    }

    /** Cloudinary downloads the file itself. */
    @Override
    public String copy(Long productId, String sourceUrl) {
        MultiValueMap<String, Object> form = signed(new TreeMap<>(Map.of(
                "public_id", publicId(productId), "overwrite", "false")));
        form.add("file", sourceUrl);
        return upload(form);
    }

    private String upload(MultiValueMap<String, Object> form) {
        Object url = call("/upload", form).get("secure_url");
        if (url == null) {
            throw new ImageStorageException("Cloudinary answered without an address", null);
        }
        return url.toString();
    }

    @Override
    public void delete(Long productId) {
        call("/destroy", signed(new TreeMap<>(Map.of("public_id", publicId(productId), "invalidate", "true"))));
    }

    private String publicId(Long productId) {
        return folder + "/products/" + productId;
    }

    private Map<?, ?> call(String path, MultiValueMap<String, Object> form) {
        try {
            Map<?, ?> body = http.post().uri(path)
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(form)
                    .retrieve()
                    .body(Map.class);
            return body == null ? Map.of() : body;
        } catch (RestClientException e) {
            throw new ImageStorageException("Cloudinary request failed", e);
        }
    }

    private MultiValueMap<String, Object> signed(TreeMap<String, String> params) {
        params.put("timestamp", String.valueOf(clock.instant().getEpochSecond()));
        MultiValueMap<String, Object> form = new LinkedMultiValueMap<>();
        params.forEach(form::add);
        form.add("signature", signature(params, apiSecret));
        form.add("api_key", apiKey);
        return form;
    }

    /** SHA-1 of the parameters sorted by name, followed by the secret. */
    static String signature(Map<String, String> params, String secret) {
        String toSign = new TreeMap<>(params).entrySet().stream()
                .map(entry -> entry.getKey() + "=" + entry.getValue())
                .collect(Collectors.joining("&"));
        try {
            MessageDigest sha1 = MessageDigest.getInstance("SHA-1");
            return HexFormat.of().formatHex(sha1.digest((toSign + secret).getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
