CREATE TRIGGER trg_dispatches_no_update BEFORE UPDATE ON dispatches FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'dispatches are immutable';
CREATE TRIGGER trg_dispatches_no_delete BEFORE DELETE ON dispatches FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'dispatches are immutable';
CREATE TRIGGER trg_returns_no_update BEFORE UPDATE ON job_returns FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'returns are immutable';
CREATE TRIGGER trg_returns_no_delete BEFORE DELETE ON job_returns FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'returns are immutable';
