package com.luiszapata.shop.product;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.util.Map;

/**
 * Gives the demo catalog its photos: any of those products without one gets a copy in the image storage.
 * Runs on every start, so a failed copy is tried again and a removed photo comes back.
 */
@Component
@ConditionalOnProperty(name = "app.images.demo-photos", havingValue = "true")
public class DemoPhotos {

    private static final Logger log = LoggerFactory.getLogger(DemoPhotos.class);

    /** From Unsplash (https://unsplash.com/license), by product name. */
    static final Map<String, String> PHOTOS = Map.ofEntries(
            Map.entry("Wireless Headphones", "photo-1505740420928-5e560c06d30e"),
            Map.entry("Mechanical Keyboard", "photo-1618384887929-16ec33fab9ef"),
            Map.entry("USB-C Hub", "photo-1616578273577-5d54546f4dec"),
            Map.entry("27\" Monitor", "photo-1587831990711-23ca6441447b"),
            Map.entry("Clean Code", "photo-1628258334105-2a0b3d6efee1"),
            Map.entry("Designing Data-Intensive Applications", "photo-1672309558498-cfcc89afff25"),
            Map.entry("Clean Code (eBook)", "photo-1592685855723-11ec58598a6d"),
            Map.entry("Ceramic Coffee Mug", "photo-1495100497150-fe209c585f50"),
            Map.entry("Desk Lamp", "photo-1570974802254-4b0ad1a755f5"),
            Map.entry("IDE Ultimate - 1 year", "photo-1515879218367-8466d910aaa4"),
            Map.entry("Photo Editor Pro", "photo-1620674156044-52b714665d46"),
            Map.entry("Password Manager Family", "photo-1615985250204-b48c0936d4fc"));

    private final ProductRepository products;
    private final ImageStorage storage;

    public DemoPhotos(ProductRepository products, ImageStorage storage) {
        this.products = products;
        this.storage = storage;
    }

    /** In the background: the API doesn't wait for the copies to start answering. */
    @EventListener(ApplicationReadyEvent.class)
    public void onStart() {
        Thread.ofVirtual().name("demo-photos").start(this::addMissing);
    }

    void addMissing() {
        for (Product product : products.findByImageUrlIsNullAndNameIn(PHOTOS.keySet())) {
            try {
                String url = storage.copy(product.getId(), source(PHOTOS.get(product.getName())));
                products.setImageUrlIfMissing(product.getId(), url);
            } catch (RuntimeException e) {
                log.warn("Could not add the demo photo of product {}: {}", product.getId(), e.getMessage());
            }
        }
    }

    private static String source(String photo) {
        return "https://images.unsplash.com/" + photo + "?w=1200&h=900&fit=crop&auto=format&q=80";
    }
}
