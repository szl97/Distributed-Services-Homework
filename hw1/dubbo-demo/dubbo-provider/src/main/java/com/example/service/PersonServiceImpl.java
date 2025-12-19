package com.example.service;

import com.example.model.Person;
import org.apache.dubbo.config.annotation.DubboService;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@DubboService(version = "1.0.0")
public class PersonServiceImpl implements PersonService {

    private Map<String, Person> personMap = new ConcurrentHashMap<>();

    @Override
    public Person createPerson(String name, int age, boolean gender) {
        Person person = new Person(name, age, gender);
        personMap.put(name, person);
        System.out.println("创建Person: " + name);
        return person;
    }

    @Override
    public Person getPerson(String name) {
        return personMap.get(name);
    }

    @Override
    public String sayHello(String name) {
        Person person = personMap.get(name);
        if (person != null) {
            return person.sayHello();
        }
        return "Hello world! " + name;
    }

    @Override
    public void setName(String oldName, String newName) {
        Person person = personMap.remove(oldName);
        if (person != null) {
            person.setName(newName);
            personMap.put(newName, person);
        }
    }

    @Override
    public void setAge(String name, int age) {
        Person person = personMap.get(name);
        if (person != null) {
            person.setAge(age);
        }
    }

    @Override
    public void setGender(String name, boolean gender) {
        Person person = personMap.get(name);
        if (person != null) {
            person.setGender(gender);
        }
    }
}
