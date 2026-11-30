package com.jobwork.repo;

import com.jobwork.domain.JobReturn;
import java.util.List;
import java.util.Optional;
import org.springframework.data.repository.Repository;

/** Append-only: deliberately exposes only save + read methods (no update/delete). */
public interface JobReturnRepository extends Repository<JobReturn, Long> {
    <S extends JobReturn> S save(S entity);
    Optional<JobReturn> findById(Long id);
    List<JobReturn> findAll();
    List<JobReturn> findByOrderIdOrderByIdAsc(Long orderId);
    boolean existsByReversalOfId(Long reversalOfId);
}
