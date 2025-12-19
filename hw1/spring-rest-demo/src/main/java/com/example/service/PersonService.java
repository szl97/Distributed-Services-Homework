package com.example.service;

import com.example.model.Person;
import java.util.List;

public interface PersonService {
    Person createPerson(Person person);
    Person getPerson(String name);
    List<Person> getAllPersons();
    Person updatePerson(String name, Person person);
    void deletePerson(String name);
    String sayHello(String name);
}
