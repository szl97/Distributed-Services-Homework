package com.example.controller;

import com.example.model.Person;
import com.example.service.PersonService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/persons")
public class PersonController {

    @Autowired
    private PersonService personService;

    @PostMapping
    public ResponseEntity<Person> createPerson(@RequestBody Person person) {
        Person created = personService.createPerson(person);
        return new ResponseEntity<>(created, HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<List<Person>> getAllPersons() {
        List<Person> persons = personService.getAllPersons();
        return ResponseEntity.ok(persons);
    }

    @GetMapping("/{name}")
    public ResponseEntity<Person> getPerson(@PathVariable String name) {
        Person person = personService.getPerson(name);
        if (person != null) {
            return ResponseEntity.ok(person);
        }
        return ResponseEntity.notFound().build();
    }

    @PutMapping("/{name}")
    public ResponseEntity<Person> updatePerson(
            @PathVariable String name,
            @RequestBody Person person) {
        Person updated = personService.updatePerson(name, person);
        if (updated != null) {
            return ResponseEntity.ok(updated);
        }
        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/{name}")
    public ResponseEntity<Void> deletePerson(@PathVariable String name) {
        personService.deletePerson(name);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{name}/hello")
    public ResponseEntity<String> sayHello(@PathVariable String name) {
        String message = personService.sayHello(name);
        return ResponseEntity.ok(message);
    }

    @PatchMapping("/{oldName}/name")
    public ResponseEntity<Person> setName(
            @PathVariable String oldName,
            @RequestParam String newName) {
        Person person = personService.getPerson(oldName);
        if (person != null) {
            person.setName(newName);
            personService.deletePerson(oldName);
            personService.createPerson(person);
            return ResponseEntity.ok(person);
        }
        return ResponseEntity.notFound().build();
    }

    @PatchMapping("/{name}/age")
    public ResponseEntity<Person> setAge(
            @PathVariable String name,
            @RequestParam int age) {
        Person person = personService.getPerson(name);
        if (person != null) {
            person.setAge(age);
            return ResponseEntity.ok(person);
        }
        return ResponseEntity.notFound().build();
    }

    @PatchMapping("/{name}/gender")
    public ResponseEntity<Person> setGender(
            @PathVariable String name,
            @RequestParam boolean gender) {
        Person person = personService.getPerson(name);
        if (person != null) {
            person.setGender(gender);
            return ResponseEntity.ok(person);
        }
        return ResponseEntity.notFound().build();
    }
}
