package com.example.service;

import com.example.model.Person;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class PersonWebService {

    private static Map<String, Person> personMap = new ConcurrentHashMap<>();

    public Person createPerson(String name, int age, boolean gender) {
        Person person = new Person(name, age, gender);
        personMap.put(name, person);
        return person;
    }

    public Person getPerson(String name) {
        return personMap.get(name);
    }

    public String getName(String personName) {
        Person person = personMap.get(personName);
        return person != null ? person.getName() : null;
    }

    public void setName(String oldName, String newName) {
        Person person = personMap.remove(oldName);
        if (person != null) {
            person.setName(newName);
            personMap.put(newName, person);
        }
    }

    public int getAge(String name) {
        Person person = personMap.get(name);
        return person != null ? person.getAge() : -1;
    }

    public void setAge(String name, int age) {
        Person person = personMap.get(name);
        if (person != null) {
            person.setAge(age);
        }
    }

    public boolean getGender(String name) {
        Person person = personMap.get(name);
        return person != null && person.isGender();
    }

    public void setGender(String name, boolean gender) {
        Person person = personMap.get(name);
        if (person != null) {
            person.setGender(gender);
        }
    }

    public String sayHello(String name) {
        Person person = personMap.get(name);
        if (person != null) {
            return person.sayHello();
        }
        return "Hello world! " + name;
    }
}
