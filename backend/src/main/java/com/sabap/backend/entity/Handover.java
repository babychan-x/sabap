package com.sabap.backend.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "handovers", schema = "public")
public class Handover {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "handover_id")
    private Integer handoverId;

    @Column(name = "application_id", nullable = false, unique = true)
    private Integer applicationId;

    @Column(name = "admin_id", nullable = false)
    private Integer adminId;

    @Column(name = "handed_over_at")
    private LocalDateTime handedOverAt;

    @Column(name = "pickup_start_at")
    private LocalDateTime pickupStartAt;

    @Column(name = "pickup_end_at")
    private LocalDateTime pickupEndAt;

    @Column(name = "display_end_at")
    private LocalDateTime displayEndAt;

    public Handover() {
    }

    public Integer getHandoverId() {
        return handoverId;
    }

    public Integer getApplicationId() {
        return applicationId;
    }

    public void setApplicationId(Integer applicationId) {
        this.applicationId = applicationId;
    }

    public Integer getAdminId() {
        return adminId;
    }

    public void setAdminId(Integer adminId) {
        this.adminId = adminId;
    }

    public LocalDateTime getHandedOverAt() {
        return handedOverAt;
    }

    public void setHandedOverAt(LocalDateTime handedOverAt) {
        this.handedOverAt = handedOverAt;
    }

    public LocalDateTime getPickupStartAt() {
        return pickupStartAt;
    }

    public void setPickupStartAt(LocalDateTime pickupStartAt) {
        this.pickupStartAt = pickupStartAt;
    }

    public LocalDateTime getPickupEndAt() {
        return pickupEndAt;
    }

    public void setPickupEndAt(LocalDateTime pickupEndAt) {
        this.pickupEndAt = pickupEndAt;
    }

    public LocalDateTime getDisplayEndAt() {
        return displayEndAt;
    }

    public void setDisplayEndAt(LocalDateTime displayEndAt) {
        this.displayEndAt = displayEndAt;
    }
}