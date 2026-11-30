package com.jobwork.repo;

import com.jobwork.domain.JobOrder;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface JobOrderRepository extends JpaRepository<JobOrder, Long> {
    /** SELECT ... FOR UPDATE: serialises concurrent dispatch/return/reversal on the same order. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from JobOrder o where o.id = :id")
    Optional<JobOrder> findByIdForUpdate(@Param("id") Long id);
}
