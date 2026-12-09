import {GraphQLBoolean, GraphQLNonNull, GraphQLObjectType, GraphQLSchema, GraphQLString} from "graphql/type";
import {createHandler} from "graphql-http/lib/use/express";
import {GQLUserType} from "../app/user/graphql/user.type";
import {userResolver} from "../app/user/graphql/user.resolver";
import {addPostResolver} from "../app/post/graphql/post.resolver";
import {GQLPostResponse} from "../app/post/graphql/post.type";

const query = new GraphQLObjectType({
    name: "RootQuery",
    fields: {
        user: {
            type: GQLUserType,
            args: {id: {type: GraphQLString}},
            resolve: userResolver
        }
    }
});
const mutation = new GraphQLObjectType({
    name: "RootMutation",
    fields: {
        addPost: {
            resolve: addPostResolver,
            args: {
                content: {type: new GraphQLNonNull(GraphQLString)},
                allowsComments: {type: GraphQLBoolean}
            },
            type: GQLPostResponse
        },
        updatePost: {
            resolve: () => {
            },
            args: {},
            type: GraphQLString
        }
    }
})
const schema = new GraphQLSchema({
    query: query,
    mutation: mutation
});

export const GQLHandler = createHandler({
    schema,
    context: (req) => {
        return {
            headers: req.headers,
        }
    },
});