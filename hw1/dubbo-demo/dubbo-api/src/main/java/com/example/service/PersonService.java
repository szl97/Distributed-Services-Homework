package com.example.service;

import com.example.model.Person;

public interface PersonService {

    Person createPerson(String name, int age, boolean gender);

    Person getPerson(String name);

    String sayHello(String name);

    void setName(String oldName, String newName);
    void setAge(String name, int age);
    void setGender(String name, boolean gender);
}
