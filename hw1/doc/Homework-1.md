# 作业1: 服务开发和调用

```java
Class person
{
    String name;
    int age;
    boolean gender;
    
    set/getName();
    set/getAge();
    set/getGender();
    
    String sayHello()
    {
        Return "Hello world!" + name;
    }
}
```

1. 基于Apache Dubbo 将上述类的方法对外提供RPC服务并调用；

2. 基于Java Spring将上述类的方法对外提供RESTful服务并调用；

3. 基于Apache Axis2将上述类的方法对外提供Web服务，生成WSDL文件，以及调用服务。
