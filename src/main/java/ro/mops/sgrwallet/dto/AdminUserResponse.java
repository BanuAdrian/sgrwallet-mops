package ro.mops.sgrwallet.dto;

public record AdminUserResponse(Long id, String name, String storeName, String email, String role, String status) {
}
