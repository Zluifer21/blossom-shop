package com.luiszapata.shop.config;

import com.luiszapata.shop.product.CloudinaryImageStorage;
import com.luiszapata.shop.product.ImageStorage;
import com.luiszapata.shop.product.LocalImageStorage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

import java.nio.file.Path;
import java.time.Clock;
import java.time.Duration;

@Configuration
public class ImageStorageConfig {

    private static final Logger log = LoggerFactory.getLogger(ImageStorageConfig.class);

    @Bean
    public ImageStorage imageStorage(@Value("${app.images.cloudinary-url:}") String cloudinaryUrl,
                                     @Value("${app.images.folder}") String folder,
                                     @Value("${app.images.dir}") Path dir,
                                     Clock clock) {
        if (cloudinaryUrl.isBlank()) {
            log.warn("CLOUDINARY_URL is not set: photos are kept in {}, which hosts without a disk lose on restart",
                    dir.toAbsolutePath());
            return new LocalImageStorage(dir, clock);
        }
        SimpleClientHttpRequestFactory timeouts = new SimpleClientHttpRequestFactory();
        timeouts.setConnectTimeout(Duration.ofSeconds(5));
        timeouts.setReadTimeout(Duration.ofSeconds(30));
        return new CloudinaryImageStorage(RestClient.builder().requestFactory(timeouts), cloudinaryUrl, folder, clock);
    }
}
