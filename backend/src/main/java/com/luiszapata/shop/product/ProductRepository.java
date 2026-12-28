package com.luiszapata.shop.product;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {

    /** Loads the category in the same query, so a page of products costs one select plus the count. */
    @Override
    @EntityGraph(attributePaths = "category")
    Page<Product> findAll(Specification<Product> spec, Pageable pageable);

    @EntityGraph(attributePaths = "category")
    Optional<Product> findWithCategoryById(Long id);

    List<Product> findByImageUrlIsNullAndNameIn(Collection<String> names);

    /** Leaves alone a product that got a photo in the meantime. */
    @Transactional
    @Modifying
    @Query("update Product p set p.imageUrl = :url where p.id = :id and p.imageUrl is null")
    int setImageUrlIfMissing(@Param("id") Long id, @Param("url") String url);

    /**
     * Locks the rows until the transaction ends, so concurrent orders for the same product wait their turn
     * instead of failing. Ordering by id makes every order take the locks in the same order (no deadlocks).
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Product p where p.id in :ids order by p.id")
    List<Product> findAllForUpdate(@Param("ids") Collection<Long> ids);
}
