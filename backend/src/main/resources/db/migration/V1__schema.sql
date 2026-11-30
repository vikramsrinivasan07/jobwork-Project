CREATE TABLE job_orders (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  order_no VARCHAR(40) NOT NULL,
  subcontractor VARCHAR(120) NOT NULL,
  item VARCHAR(120) NOT NULL,
  process_name VARCHAR(120) NOT NULL,
  quantity INT NOT NULL,
  rate_per_piece DECIMAL(12,2) NOT NULL,
  expected_return_date DATE NOT NULL,
  created_at DATETIME(6) NOT NULL,
  CONSTRAINT uq_order_no UNIQUE (order_no),
  CONSTRAINT ck_order_qty CHECK (quantity > 0),
  CONSTRAINT ck_order_rate CHECK (rate_per_piece > 0)
) ENGINE=InnoDB;

CREATE INDEX idx_orders_subcontractor ON job_orders (subcontractor);

-- quantity is signed: a reversal row stores the negated quantity and points at the original.
CREATE TABLE dispatches (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT NOT NULL,
  dc_number VARCHAR(40) NULL,
  dispatch_date DATE NOT NULL,
  quantity INT NOT NULL,
  reversal_of_id BIGINT NULL,
  reason VARCHAR(255) NULL,
  created_at DATETIME(6) NOT NULL,
  CONSTRAINT fk_dispatch_order FOREIGN KEY (order_id) REFERENCES job_orders (id),
  CONSTRAINT fk_dispatch_reversal FOREIGN KEY (reversal_of_id) REFERENCES dispatches (id),
  CONSTRAINT uq_dispatch_dc UNIQUE (dc_number),
  CONSTRAINT uq_dispatch_reversal UNIQUE (reversal_of_id),   -- an entry can be reversed only once
  CONSTRAINT ck_dispatch_qty CHECK (quantity <> 0)
) ENGINE=InnoDB;

CREATE INDEX idx_dispatch_order ON dispatches (order_id);

CREATE TABLE job_returns (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT NOT NULL,
  return_date DATE NOT NULL,
  accepted INT NOT NULL,
  rejected INT NOT NULL,
  rework INT NOT NULL,
  scrap INT NOT NULL,
  reversal_of_id BIGINT NULL,
  reason VARCHAR(255) NULL,
  created_at DATETIME(6) NOT NULL,
  CONSTRAINT fk_return_order FOREIGN KEY (order_id) REFERENCES job_orders (id),
  CONSTRAINT fk_return_reversal FOREIGN KEY (reversal_of_id) REFERENCES job_returns (id),
  CONSTRAINT uq_return_reversal UNIQUE (reversal_of_id)
) ENGINE=InnoDB;

CREATE INDEX idx_return_order ON job_returns (order_id);
