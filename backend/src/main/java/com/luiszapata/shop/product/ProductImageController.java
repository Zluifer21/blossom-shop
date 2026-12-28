package com.luiszapata.shop.product;

import com.luiszapata.shop.product.dto.ProductResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Duration;

@RestController
@RequestMapping("/api/products/{id}/image")
@Tag(name = "Product images", description = "Photos are public; changes need the ADMIN role")
public class ProductImageController {

    private final ProductImageService images;

    public ProductImageController(ProductImageService images) {
        this.images = images;
    }

    @GetMapping
    @Operation(summary = "The photo of a product, when the API is the one storing it")
    public ResponseEntity<byte[]> get(@PathVariable Long id) {
        ProductImageService.Photo photo = images.get(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(photo.contentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable())
                .body(photo.content());
    }

    @PutMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Upload or replace the photo: JPEG, PNG or WebP up to 2 MB (ADMIN)")
    public ProductResponse upload(@PathVariable Long id, @RequestPart("file") MultipartFile file) throws IOException {
        return images.save(id, file.getBytes());
    }

    @DeleteMapping
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Remove the photo (ADMIN)")
    public ProductResponse delete(@PathVariable Long id) {
        return images.delete(id);
    }
}
