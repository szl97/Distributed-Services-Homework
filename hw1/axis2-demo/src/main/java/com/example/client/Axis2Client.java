package com.example.client;

import org.apache.axis2.addressing.EndpointReference;
import org.apache.axis2.client.Options;
import org.apache.axis2.rpc.client.RPCServiceClient;
import javax.xml.namespace.QName;

public class Axis2Client {

    private static final String SERVICE_URL =
        "http://localhost:8090/axis2/services/PersonWebService";
    private static final String NAMESPACE = "http://service.example.com";

    public static void main(String[] args) {
        try {
            System.out.println("======= Axis2 Web Service 调用测试 =======");

            // 创建RPC客户端
            RPCServiceClient serviceClient = new RPCServiceClient();
            Options options = serviceClient.getOptions();
            options.setTo(new EndpointReference(SERVICE_URL));

            // 1. 调用 createPerson
            System.out.println("\n1. 调用 createPerson");
            QName createOp = new QName(NAMESPACE, "createPerson");
            Object[] createArgs = new Object[]{"赵六", 35, true};
            Class<?>[] createReturnTypes = new Class[]{Object.class};

            Object[] createResult = serviceClient.invokeBlocking(
                createOp, createArgs, createReturnTypes);
            System.out.println("创建Person成功");

            // 2. 调用 sayHello
            System.out.println("\n2. 调用 sayHello");
            QName sayHelloOp = new QName(NAMESPACE, "sayHello");
            Object[] helloArgs = new Object[]{"赵六"};
            Class<?>[] helloReturnTypes = new Class[]{String.class};

            Object[] helloResult = serviceClient.invokeBlocking(
                sayHelloOp, helloArgs, helloReturnTypes);
            System.out.println("sayHello返回: " + helloResult[0]);

            // 3. 调用 getAge
            System.out.println("\n3. 调用 getAge");
            QName getAgeOp = new QName(NAMESPACE, "getAge");
            Object[] getAgeArgs = new Object[]{"赵六"};
            Class<?>[] getAgeReturnTypes = new Class[]{Integer.class};

            Object[] ageResult = serviceClient.invokeBlocking(
                getAgeOp, getAgeArgs, getAgeReturnTypes);
            System.out.println("获取年龄: " + ageResult[0]);

            // 4. 调用 setAge
            System.out.println("\n4. 调用 setAge");
            QName setAgeOp = new QName(NAMESPACE, "setAge");
            Object[] setAgeArgs = new Object[]{"赵六", 36};
            serviceClient.invokeRobust(setAgeOp, setAgeArgs);
            System.out.println("设置年龄成功");

            // 5. 再次获取年龄验证
            System.out.println("\n5. 验证年龄修改");
            Object[] newAgeResult = serviceClient.invokeBlocking(
                getAgeOp, getAgeArgs, getAgeReturnTypes);
            System.out.println("更新后的年龄: " + newAgeResult[0]);

            // 6. 调用 getName
            System.out.println("\n6. 调用 getName");
            QName getNameOp = new QName(NAMESPACE, "getName");
            Object[] getNameArgs = new Object[]{"赵六"};
            Class<?>[] getNameReturnTypes = new Class[]{String.class};

            Object[] nameResult = serviceClient.invokeBlocking(
                getNameOp, getNameArgs, getNameReturnTypes);
            System.out.println("获取名字: " + nameResult[0]);

            // 7. 调用 getGender
            System.out.println("\n7. 调用 getGender");
            QName getGenderOp = new QName(NAMESPACE, "getGender");
            Object[] getGenderArgs = new Object[]{"赵六"};
            Class<?>[] getGenderReturnTypes = new Class[]{Boolean.class};

            Object[] genderResult = serviceClient.invokeBlocking(
                getGenderOp, getGenderArgs, getGenderReturnTypes);
            System.out.println("获取性别: " + genderResult[0]);

            System.out.println("\n======= 测试完成 =======");

        } catch (Exception e) {
            System.err.println("调用失败: " + e.getMessage());
            e.printStackTrace();
        }
    }
}
