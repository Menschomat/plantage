package de.menschomat.plantage.sensor;

import de.menschomat.plantage.common.UuidV7;
import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "metric_readings")
public class MetricReading extends PanacheEntityBase {
    @Id
    public UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "metric_id", nullable = false)
    public Metric metric;

    @Column(name = "measured_at", nullable = false)
    public OffsetDateTime measuredAt;

    @Column(name = "received_at", nullable = false)
    public OffsetDateTime receivedAt;

    @Column(name = "raw_value")
    public Integer rawValue;

    @Column(name = "numeric_value", nullable = false)
    public Double numericValue;

    @Column(nullable = false)
    public String unit;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    public String payload;

    @PrePersist
    void prePersist() {
        if (id == null) {
            id = UuidV7.generate();
        }
        if (receivedAt == null) {
            receivedAt = OffsetDateTime.now();
        }
    }
}
