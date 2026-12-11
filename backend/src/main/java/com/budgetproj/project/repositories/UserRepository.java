package com.budgetproj.project.repositories;

import com.budgetproj.project.models.User;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, String> {
}
