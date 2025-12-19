package com.example.service;

import com.example.model.Person;
import org.springframework.stereotype.Service;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class PersonServiceImpl implements PersonService {

    private Map<String, Person> personMap = new ConcurrentHashMap<>();

    @Override
    public Person createPerson(Person person) {
        personMap.put(person.getName(), person);
        return person;
    }

    @Override
    public Person getPerson(String name) {
        return personMap.get(name);
    }

    @Override
    public List<Person> getAllPersons() {
        return new ArrayList<>(personMap.values());
    }

    @Override
    public Person updatePerson(String name, Person person) {
        if (personMap.containsKey(name)) {
            personMap.remove(name);
            personMap.put(person.getName(), person);
            return person;
        }
        return null;
    }

    @Override
    public void deletePerson(String name) {
        personMap.remove(name);
    }

    @Override
    public String sayHello(String name) {
        Person person = personMap.get(name);
        if (person != null) {
            return person.sayHello();
        }
        return "Hello world! " + name;
    }
}
