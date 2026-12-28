package com.luiszapata.shop.product;

import com.luiszapata.shop.common.ImageStorageException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DemoPhotosTest {

    @Mock
    ProductRepository products;
    @Mock
    ImageStorage storage;

    private static Product product(long id, String name) {
        Product product = new DigitalProduct(name, "", BigDecimal.ONE, 1, null, "Single user");
        ReflectionTestUtils.setField(product, "id", id);
        return product;
    }

    @Test
    void addMissing_copiesEachPhotoAndCarriesOnAfterAFailure() {
        when(products.findByImageUrlIsNullAndNameIn(DemoPhotos.PHOTOS.keySet()))
                .thenReturn(List.of(product(1, "Desk Lamp"), product(2, "Clean Code")));
        when(storage.copy(eq(1L), anyString())).thenThrow(new ImageStorageException("down", null));
        when(storage.copy(eq(2L), contains(DemoPhotos.PHOTOS.get("Clean Code")))).thenReturn("https://stored/2");

        new DemoPhotos(products, storage).addMissing();

        verify(products).setImageUrlIfMissing(2L, "https://stored/2");
        verify(products, never()).setImageUrlIfMissing(eq(1L), any());
    }
}
