package com.jsp.controller;

import com.jsp.entity.Category;
import com.jsp.exception.*;
import com.jsp.repository.CategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/categories")
@RequiredArgsConstructor
public class CategoryController {

    private final CategoryRepository categoryRepository;

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> list() {
        List<Map<String, Object>> result = categoryRepository.findByIsActiveTrue().stream()
                .map(c -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("categoryId", c.getCategoryId());
                    m.put("name", c.getName());
                    return m;
                })
                .toList();
        return ResponseEntity.ok(result);
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> create(@RequestBody Map<String, String> req) {
        String name = req.get("name");
        if (name == null || name.isBlank()) throw new BadRequestException("Category name is required.");
        if (categoryRepository.existsByName(name)) throw new ConflictException("Category already exists.");
        Category cat = Category.builder()
                .name(name.trim())
                .description(req.get("description"))
                .build();
        categoryRepository.save(cat);
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("categoryId", cat.getCategoryId());
        body.put("name", cat.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(body);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Map<String, String>> update(@PathVariable Integer id, @RequestBody Map<String, String> req) {
        Category cat = categoryRepository.findById(id).orElseThrow(() -> new NotFoundException("Category not found."));
        if (req.containsKey("name")) cat.setName(req.get("name"));
        if (req.containsKey("description")) cat.setDescription(req.get("description"));
        categoryRepository.save(cat);
        return ResponseEntity.ok(Map.of("message", "Category updated."));
    }

    @PatchMapping("/{id}/deactivate")
    public ResponseEntity<Map<String, String>> deactivate(@PathVariable Integer id) {
        Category cat = categoryRepository.findById(id).orElseThrow(() -> new NotFoundException("Category not found."));
        cat.setActive(false);
        categoryRepository.save(cat);
        return ResponseEntity.ok(Map.of("message", "Category deactivated."));
    }
}
