package com.jobwork.repo;

import com.jobwork.domain.Dispatch;
import java.util.List;
import java.util.Optional;
import org.springframework.data.repository.Repository;

/** Append-only: deliberately exposes only save + read methods (no update/delete). */
public interface DispatchRepository extends Repository<Dispatch, Long> {
    <S extends Dispatch> S save(S entity);
    Optional<Dispatch> findById(Long id);
    List<Dispatch> findAll();
    List<Dispatch> findByOrderIdOrderByIdAsc(Long orderId);
    boolean existsByDcNumber(String dcNumber);
    boolean existsByReversalOfId(Long reversalOfId);
}
